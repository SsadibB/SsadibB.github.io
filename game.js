/* Mini arcade shooter. Plays itself until someone presses play. */
(()=>{const cv=document.getElementById("game"),x=cv.getContext("2d"),btn=document.getElementById("play"),best=document.getElementById("best"),calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
const W=160,H=120,S=4,A=[["..#.....#..","...#...#...","..#######..",".##.###.##.","###########","#.#######.#","#.#.....#.#","...##.##..."],["...##...","..####..",".######.","##.##.##","########","..#..#..",".#.##.#.","#.#..#.#"],["....####....",".##########.","############","###..##..###","############","...##..##...","..##.##.##..","##........##"]],C=["#ffd23f","#ff5a3c","#57c7ff"],SHIP=[".....#.....","....###....","...#####...",".#########.","###########","##.#####.##"];
const spr=(rows,c)=>{const k=document.createElement("canvas");k.width=rows[0].length;k.height=rows.length;const g=k.getContext("2d");g.fillStyle=c;rows.forEach((r,j)=>[...r].forEach((q,i)=>q==="#"&&g.fillRect(i,j,1,1)));return k};
const al=A.map((a,i)=>spr(a,C[i])),ship=spr(SHIP,"#fff"),PU={R:"#ffd23f",T:"#ff5a3c",S:"#57c7ff",L:"#6be38a"};
let hi=0;try{hi=+localStorage.getItem("arcadeBest")||0}catch(e){}
let man=false,over=0,px,score,lives,wave,en,bul,eb,pup,fx,cool,inv,rapid,triple,shield,dir,key=0,target=null;
const rows=()=>{en=[];for(let r=0;r<Math.min(5,2+wave);r++)for(let c=0;c<7;c++)en.push({x:14+c*18,y:12+r*11,k:r%3});dir=1};
const reset=()=>{px=80;score=0;lives=3;wave=1;bul=[];eb=[];pup=[];fx=[];cool=inv=rapid=triple=shield=0;over=0;target=null;rows()};
const say=()=>best.textContent=hi?`Your best score: ${hi}`:"";say();
const boom=(a,b,c)=>{for(let i=0;i<9;i++)fx.push({x:a,y:b,vx:Math.random()*2-1,vy:Math.random()*2-1,l:18,c})};
function step(){if(over){if(--over===0){man=false;cv.classList.remove('on');btn.textContent="Play again";reset()}return}
 if(man){if(key)px+=key*1.9;else if(target!==null)px+=Math.max(-2.6,Math.min(2.6,target-px))}
 else{const d=eb.find(b=>b.y>70&&Math.abs(b.x-px)<9),e=en.reduce((m,q)=>!m||q.y>m.y?q:m,null);px+=d?(d.x>px?-1.3:1.3):e?Math.max(-1,Math.min(1,e.x+5-px)):0}
 px=Math.max(7,Math.min(W-7,px));for(const k of[0])inv&&inv--,rapid&&rapid--,triple&&triple--,shield&&shield--;
 if(--cool<=0){cool=rapid?7:15;for(const v of triple?[-.5,0,.5]:[0])bul.push({x:px,y:106,v})}
 const sp=(.12+wave*.05)*(1+(1-en.length/35)*1.5);let turn=false;en.forEach(e=>{e.x+=dir*sp;if(e.x<3||e.x>W-14)turn=true});if(turn){dir*=-1;en.forEach(e=>{e.y+=3;e.x+=dir*sp*2})}
 if(en.length&&Math.random()<.012+wave*.004){const e=en[Math.random()*en.length|0];eb.push({x:e.x+5,y:e.y+8})}
 bul=bul.filter(b=>{b.y-=2.6;b.x+=b.v;const i=en.findIndex(e=>b.x>e.x-1&&b.x<e.x+12&&b.y>e.y&&b.y<e.y+9);if(i>=0){const e=en[i];en.splice(i,1);boom(e.x+5,e.y+4,C[e.k]);score+=10*wave;if(Math.random()<.1)pup.push({x:e.x+5,y:e.y,t:"RTSL"[Math.random()*4|0]});return false}return b.y>0});
 eb=eb.filter(b=>{b.y+=1.1+wave*.06;if(!inv&&b.y>104&&b.y<113&&Math.abs(b.x-px)<6){hurt();return false}return b.y<H});
 pup=pup.filter(p=>{p.y+=.6;if(p.y>102&&p.y<114&&Math.abs(p.x-px)<9){if(p.t==="R")rapid=400;if(p.t==="T")triple=400;if(p.t==="S")shield=400;if(p.t==="L")lives=Math.min(5,lives+1);boom(p.x,p.y,PU[p.t]);return false}return p.y<H});
 fx=fx.filter(f=>(f.x+=f.vx,f.y+=f.vy,--f.l>0));
 if(en.some(e=>e.y>96)){lives=1;shield=0;hurt()}if(!en.length){wave++;rows()}}
function hurt(){if(shield){shield=0;inv=40;return}boom(px,108,"#fff");inv=90;if(--lives<=0){if(man&&score>hi){hi=score;try{localStorage.setItem("arcadeBest",hi)}catch(e){}say()}over=130}}
const stars=[...Array(50)].map(()=>[Math.random()*W,Math.random()*H,.1+Math.random()*.4]);
function draw(){x.setTransform(S,0,0,S,0,0);x.imageSmoothingEnabled=false;x.fillStyle="#0c1220";x.fillRect(0,0,W,H);stars.forEach(s=>{s[1]=(s[1]+s[2])%H;x.fillStyle=`rgba(255,255,255,${s[2]*2})`;x.fillRect(s[0]|0,s[1]|0,1,1)});
 en.forEach(e=>x.drawImage(al[e.k],e.x|0,e.y|0));x.fillStyle="#fff";bul.forEach(b=>x.fillRect(b.x|0,b.y|0,1,4));x.fillStyle="#ff8f6b";eb.forEach(b=>x.fillRect(b.x|0,b.y|0,2,3));
 if(!over&&!(inv&4)){x.drawImage(ship,(px-5)|0,106);if(shield){x.strokeStyle="#57c7ff";x.beginPath();x.arc(px,109,10,0,7);x.stroke()}}fx.forEach(f=>{x.fillStyle=f.c;x.fillRect(f.x|0,f.y|0,1.500,1.500)});
 x.setTransform(1,0,0,1,0,0);x.textAlign="center";x.font="22px 'Lilita One',sans-serif";pup.forEach(p=>{x.fillStyle=PU[p.t];x.fillText(p.t,p.x*S,p.y*S)});x.fillStyle="#fff";x.font="20px 'Lilita One',sans-serif";x.textAlign="left";x.fillText(score,16,28);x.textAlign="right";x.fillText("Lives "+lives,W*S-16,28);x.textAlign="center";
 if(over){x.font="56px 'Lilita One',sans-serif";x.fillText("Game over",W*S/2,H*S/2)}else if(!man){x.fillStyle="#ffd23f";x.fillText("Demo. Press play to take over",W*S/2,H*S-14)}}
const play=()=>{reset();man=true;cv.classList.add('on');btn.textContent="Restart";cv.focus({preventScroll:true});cv.scrollIntoView({block:"center",behavior:calm?"auto":"smooth"})};btn.onclick=play;
cv.addEventListener("pointerdown",()=>man||over||play());cv.addEventListener("pointermove",e=>{const b=cv.getBoundingClientRect();target=(e.clientX-b.left)/b.width*W;key=0});
cv.addEventListener("keydown",e=>{const k={ArrowLeft:-1,a:-1,ArrowRight:1,d:1}[e.key];if(k){key=k;target=null;e.preventDefault()}if(e.key==="Enter"&&!man)play()});cv.addEventListener("keyup",()=>key=0);
reset();let on=false,last=0;new IntersectionObserver(e=>on=e[e.length-1].isIntersecting).observe(cv);draw();
(function loop(ms=0){requestAnimationFrame(loop);if(!on||ms-last<15||(calm&&!man&&!over))return;last=ms;step();draw()})();
})();
