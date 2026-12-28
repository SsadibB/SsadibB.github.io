/* Auras around the most reacted projects: silver, golden, diamond, and Conqueror's Haki for number one.
   One loop draws every aura, and only while its card is on screen. */
window.Aura=(()=>{
const calm=window.CALM,rnd=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const sprite=(...st)=>{const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d"),r=g.createRadialGradient(32,32,0,32,32,32);st.forEach(([p,k])=>r.addColorStop(p,k));g.fillStyle=r;g.fillRect(0,0,64,64);return c};
const puff=(r,g,b,a=1)=>sprite([0,`rgba(${r},${g},${b},${a})`],[.35,`rgba(${r},${g},${b},${a*.55})`],[1,`rgba(${r},${g},${b},0)`]);
const KIND={
 silver:{fire:[puff(255,255,255,.75),puff(196,212,232,.8)],rate:.05,rise:[18,46],size:[12,24],glint:"255,255,255",stars:1.2},
 golden:{fire:[puff(255,214,64,.95),puff(255,150,20,.9),puff(255,244,170,.9)],rate:.2,rise:[46,110],size:[14,32],glint:"255,240,150",stars:1.6},
 diamond:{fire:[puff(120,235,255,.85),puff(190,160,255,.7),puff(235,255,255,.9)],rate:.12,rise:[22,60],size:[14,30],glint:"190,250,255",stars:7,prism:true},
 haki:{smoke:[puff(6,0,3,1),puff(20,0,6,1)],fire:[puff(255,24,30,.8),puff(200,0,18,.9),puff(110,0,40,.7)],rate:.2,rise:[40,120],size:[16,36],bolts:true,wave:true}};
const on=new Map();let raf=0,last=0;

/* a point on the card's edge, t from 0 to 1 clockwise from the top left, with the direction pointing out */
const edge=(a,t)=>{const{w,h,M}=a,p=2*(w+h);let d=((t%1+1)%1)*p;if(d<w)return[M+d,M,0,-1];d-=w;if(d<h)return[M+w,M+d,1,0];d-=h;if(d<w)return[M+w-d,M+h,0,1];return[M,M+h-(d-w),-1,0]};
/* a soft mask: full strength at the card, nothing at all before the layer ends, so no edge can show */
const feather=a=>{const m=document.createElement("canvas"),q=.5;m.width=a.W*q;m.height=a.H*q;const g=m.getContext("2d");g.scale(q,q);const N=a.M-3;
 for(let o=N;o>=0;o-=1.5){const u=1-o/N,v=u*u*(3-2*u);g.beginPath();g.roundRect(a.M-o,a.M-o,a.w+2*o,a.h+2*o,a.R+o);g.globalCompositeOperation="destination-out";g.fillStyle="#000";g.fill();g.globalCompositeOperation="source-over";g.fillStyle=`rgba(0,0,0,${v})`;g.fill()}
 return m};
const fit=a=>{const c=a.card;a.w=c.offsetWidth;a.h=c.offsetHeight;a.M=a.out||a.pop?84:62;const W=a.w+2*a.M,H=a.h+2*a.M,q=a.q=Math.min(devicePixelRatio||1,W*H>5e5?1:1.5),cv=a.cv;cv.width=W*q;cv.height=H*q;a.W=W;a.H=H;cv.style.width=W+"px";cv.style.height=H+"px";
 const b=c.clientLeft;if(a.out||a.pop){cv.style.left=c.offsetLeft-a.M+"px";cv.style.top=c.offsetTop-a.M+"px"}else{cv.style.left=cv.style.top=-a.M-b+"px"}
 a.R=parseFloat(getComputedStyle(c).borderTopLeftRadius)||28;a.mask=feather(a);if(calm)still(a)};

const bolt=a=>{const t0=Math.random(),len=rnd(130,420)/(2*(a.w+a.h))*(Math.random()<.5?-1:1),n=9+(Math.random()*6|0),pts=[],twig=[];
 for(let i=0;i<=n;i++){const[x,y,nx,ny]=edge(a,t0+len*i/n),o=rnd(-16,a.M*.42);pts.push([x+nx*o+rnd(-5,5),y+ny*o+rnd(-5,5)]);
  if(i&&i<n&&Math.random()<.3){let px=pts[i][0],py=pts[i][1];const tw=[[px,py]],s=a.M*.24;for(let j=0;j<3;j++){px+=nx*s*rnd(.3,1.1)+ny*rnd(-14,14);py+=ny*s*rnd(.3,1.1)+nx*rnd(-14,14);tw.push([px,py])}twig.push(tw)}}
 return{pts,twig,age:0,life:rnd(.3,.65),w:rnd(.8,1.5)}};
const step=(a,dt)=>{const k=a.k,per=2*(a.w+a.h),f=a.M/60;a.t+=dt;a.due+=per*k.rate*dt;
 while(a.due>1&&a.ps.length<320){a.due--;let t=Math.random();const[x,y,nx,ny]=edge(a,t);if(ny>0&&Math.random()<.45)continue;const dark=k.smoke&&Math.random()<.6,set=dark?k.smoke:k.fire;
  a.ps.push({x:x-nx*4,y:y-ny*4,vx:nx*rnd(4,26)*f,vy:(ny*8-rnd(...k.rise))*f,s:rnd(...k.size)*(.45+.55*f)*(dark?1.25:1),im:set[Math.random()*set.length|0],dark,age:0,life:rnd(.5,1.15),ph:rnd(0,TAU)})}
 a.ps=a.ps.filter(p=>{p.age+=dt;p.x+=(p.vx+Math.sin(a.t*6+p.ph)*12)*dt;p.y+=p.vy*dt;return p.age<p.life});
 if(k.stars&&Math.random()<k.stars*dt*per/1000){const[x,y,nx,ny]=edge(a,Math.random()),o=rnd(-6,a.M*.6);a.st.push({x:x+nx*o,y:y+ny*o,age:0,life:rnd(.5,1.1),s:rnd(6,15)*(.6+.4*f),r:rnd(-.4,.4),h:rnd(170,310)})}
 a.st=a.st.filter(s=>(s.age+=dt)<s.life);
 if(k.bolts){a.next-=dt;if(a.next<0){a.next=rnd(.12,.32);a.bs.push(bolt(a));if(Math.random()<.3)a.bs.push(bolt(a))}a.bs=a.bs.filter(b=>(b.age+=dt)<b.life)}};

const card=(g,a,o=0)=>{g.beginPath();const r=Math.max(0,a.R+o);g.roundRect(a.M-o,a.M-o,a.w+2*o,a.h+2*o,r)};
/* a bolt is a filled shape that narrows to a point: at both ends, or only at the tip for a branch */
const spike=(g,p,w,branch)=>{const n=p.length-1,L=[],R=[];p.forEach(([x,y],i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(n,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,u=i/n,h=w/2*(branch?1-u:Math.min(1,Math.sin(Math.PI*u)*1.5));L.push([x-dy/l*h,y+dx/l*h]);R.push([x+dy/l*h,y-dx/l*h])});g.beginPath();[...L,...R.reverse()].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};
const draw=a=>{const g=a.cv.getContext("2d"),k=a.k,{W,H,M}=a;g.setTransform(a.q,0,0,a.q,0,0);g.clearRect(0,0,W,H);
 /* flames and smoke stay outside the card, so its picture and words stay clear */
 g.save();g.beginPath();g.rect(0,0,W,H);g.roundRect(M+3,M+3,a.w-6,a.h-6,a.R);g.clip("evenodd");
 const flame=dark=>{for(const p of a.ps){if(!!p.dark!==dark)continue;const u=p.age/p.life,s=p.s*(1+u*.5),near=clamp((Math.min(p.x,p.y,W-p.x,H-p.y)-s*.35)/9,0,1);g.globalAlpha=Math.sin(Math.PI*Math.min(1,u*1.15+.12))*near;{const v=dark?1:.62;g.drawImage(p.im,p.x-s*v,p.y-s*1.6,s*2*v,s*3)}}};
 flame(true);g.globalCompositeOperation=a.tier==="silver"?"source-over":"lighter";flame(false);g.globalCompositeOperation="source-over";g.globalAlpha=1;
 if(k.wave){const u=a.t%3.4/1.1;if(u<1){for(let i=0;i<2;i++){const v=clamp(u-i*.16,0,1);card(g,a,v*M*.8);g.strokeStyle=i?`rgba(10,0,6,${(1-v)*.045})`:`rgba(255,30,50,${(1-v)*.05})`;for(let l=36;l>0;l-=2.5){g.lineWidth=l;g.stroke()}}}}
 g.restore();
 /* light running around the border */
 if(k.glint)for(let j=0;j<2;j++){const h=a.t*.11+j*.5;for(let i=0;i<34;i++){const[x,y]=edge(a,h-i*.0022);g.globalAlpha=(1-i/34)*.5;g.fillStyle=k.prism?`hsl(${(a.t*70+i*6+j*150)%360},100%,82%)`:`rgb(${k.glint})`;g.beginPath();g.arc(x,y,4*(1-i/40),0,TAU);g.fill()}}
 for(const s of a.st){const u=Math.sin(Math.PI*s.age/s.life),z=s.s*u;g.save();g.translate(s.x,s.y);g.rotate(s.r+s.age*.8);g.globalAlpha=u;g.fillStyle=k.prism?`hsl(${s.h},100%,86%)`:"#fff";g.beginPath();for(let i=0;i<8;i++){const q=i*Math.PI/4,l=i%2?z*.22:z;g.lineTo(Math.cos(q)*l,Math.sin(q)*l)}g.fill();g.restore()}
 /* black lightning with a red edge */
 g.lineJoin="round";g.lineCap="round";for(const b of a.bs){const u=1-b.age/b.life;g.globalAlpha=Math.min(1,u*2);for(const[c,l]of[["rgba(255,0,36,.14)",26],["rgba(255,0,36,.22)",17],["#ff1a35",9.5],["#0a0004",5.5]]){g.fillStyle=c;spike(g,b.pts,l*b.w);for(const w of b.twig)spike(g,w,l*b.w*.6,true)}}
 g.globalAlpha=1;g.globalCompositeOperation="destination-in";g.drawImage(a.mask,0,0,W,H);g.globalCompositeOperation="source-over"};
/* with animations off: one still picture */
const still=a=>{a.ps=[];a.st=[];a.bs=[];a.t=.25;for(let i=0;i<45;i++)step(a,.03);if(a.k.bolts)a.bs=[0,1,2,3,4].map(()=>bolt(a));draw(a)};
const loop=n=>{raf=0;const dt=Math.min(.05,(n-last)/1000||.016);last=n;let any=false,top=false;for(const a of on.values())top=top||a.pop;/* cards behind an open project rest */for(const a of on.values())if(a.seen&&(a.pop||!top)){any=true;step(a,dt);draw(a)}if(any&&!document.hidden)raf=requestAnimationFrame(loop)};
const wake=()=>{if(!raf&&!calm){last=performance.now();raf=requestAnimationFrame(loop)}};
document.addEventListener("visibilitychange",()=>document.hidden||wake());
const io=new IntersectionObserver(es=>{for(const e of es){const a=on.get(e.target);if(a){a.seen=e.isIntersecting;if(a.seen)wake()}}},{rootMargin:"60px"}),ro=new ResizeObserver(es=>es.forEach(e=>{const a=on.get(e.target);a&&fit(a)}));
addEventListener("resize",()=>on.forEach(fit));
const drop=c=>{const a=on.get(c);if(!a)return;io.unobserve(c);ro.unobserve(c);a.cv.remove();c.classList.remove("aura","a-"+a.tier);on.delete(c)};
/* list: [[card, "haki"|"diamond"|"golden"|"silver"], …] */
const set=list=>{for(const c of[...on.keys()])if(!on.get(c).pop&&!list.some(([e,t])=>e===c&&on.get(c).tier===t))drop(c);
 for(const[c,tier]of list){if(on.has(c))continue;const out=c.matches(".feature"),cv=document.createElement("canvas");cv.className="auracv";cv.setAttribute("aria-hidden","true");const a={card:c,tier,k:KIND[tier],cv,out,ps:[],st:[],bs:[],t:rnd(0,3),due:0,next:0,seen:false};
  on.set(c,a);c.classList.add("aura","a-"+tier);out?c.after(cv):c.append(cv);fit(a);io.observe(c);ro.observe(c)}};
/* the aura around an open project: a see-through layer above the window, so nothing cuts it off */
const around=(d,tier)=>{for(const[c,a]of[...on])if(a.pop&&(c!==d||a.tier!==tier))drop(c);wake();if(!d||!tier||on.has(d))return;const cv=document.createElement("canvas");d.classList.add("aura","a-"+tier);
 if(!cv.showPopover)return;cv.className="auracv pop";cv.popover="manual";cv.setAttribute("aria-hidden","true");document.body.append(cv);cv.showPopover();const a={card:d,tier,k:KIND[tier],cv,pop:true,ps:[],st:[],bs:[],t:0,due:0,next:0,seen:true};on.set(d,a);fit(a);ro.observe(d);wake()};
return{set,around};
})();
