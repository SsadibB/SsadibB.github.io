/* Project reactions: only the numbers. No names, no sign-in.
   The totals live in Abacus, a free public counter; it gets a random site code and the project name, nothing about the visitor. */
window.Reacts=(()=>{
const LOCAL=/^(localhost|127\.0\.0\.1|)$/.test(location.hostname)||new URLSearchParams(location.search).has("preview");
const API="https://abacus.jasoncameron.dev/",NS="pf-8079645db1384f48"+(LOCAL?"-test":"");/* trying things out never changes the real numbers */
const KINDS=["heart","fire","star","wow"],WORD={heart:"love",fire:"fire",star:"star",wow:"wow"};
const slug=t=>{const s=String(t).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,50);if(s)return s;let h=7;for(const c of String(t))h=(h*31+c.codePointAt(0))>>>0;return"p"+h};
const SAVE="reacted"+(LOCAL?"Test":"");let mine={};try{mine=JSON.parse(localStorage.getItem(SAVE))||{}}catch(e){}
const keep=()=>{try{localStorage.setItem(SAVE,JSON.stringify(mine))}catch(e){}};
const num={},seen={};let box=null,title="";
const call=async(what,key)=>{const r=await fetch(API+what+"/"+NS+"/"+key,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});if(r.status===404&&what==="get")return 0;if(!r.ok)throw Error("counter "+r.status);return+(await r.json()).value||0};
const draw=()=>{if(!box||!box.isConnected)return;box.querySelectorAll("[data-react]").forEach(b=>{const k=b.dataset.react,id=slug(title)+"."+k,n=num[id],s=document.createElement("span");s.className="ri";s.innerHTML=ICON[k];b.replaceChildren(s);
 if(n!==undefined){const c=document.createElement("b");c.textContent=n.toLocaleString("en");b.append(c)}
 b.setAttribute("aria-pressed",!!mine[id]);b.setAttribute("aria-label",`React with ${WORD[k]}${n!==undefined?`, ${n} so far`:""}`)})};
const say=t=>{const m=box&&box.querySelector(".rmsg");if(m)m.textContent=t||""};
/* opening a project reads its four numbers, at most once every 20 seconds */
const mount=(root,g)=>{box=root;title=g.title;draw();const s=slug(title);if(Date.now()-(seen[s]||0)<20000)return;seen[s]=Date.now();
 KINDS.forEach(k=>{const id=s+"."+k;call("get",id).then(n=>{num[id]=Math.max(n,mine[id]?num[id]||0:0);if(title===g.title)draw()}).catch(()=>{seen[s]=0})})};
/* each visitor can give each reaction once per project */
const click=async k=>{const id=slug(title)+"."+k,b0=box;if(mine[id])return say("You already gave this one. Thank you!");
 const old=num[id];mine[id]=1;if(old!==undefined)num[id]=old+1;draw();say("");
 try{const n=await call("hit",id);num[id]=n;keep();draw();if(box===b0)say("Thanks for the reaction!")}
 catch(e){delete mine[id];if(old===undefined)delete num[id];else num[id]=old;draw();if(box===b0)say("Your reaction could not be saved. Please try again.")}};
const html=()=>`<div class="reacts"><div class="react" role="group" aria-label="React to this project">${KINDS.map(k=>`<button type="button" data-react="${k}"></button>`).join("")}</div><p class="rmsg" role="status"></p></div>`;
return{mount,click,html};
})();
