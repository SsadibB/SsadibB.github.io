(async()=>{
const $=s=>document.querySelector(s),el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
const local=location.protocol==="file:"||["localhost","127.0.0.1","[::1]"].includes(location.hostname);
let D,tab="projects",gh=null,uid=0;
const say=(t,bad)=>{$("#msg").textContent=t;$("#msg").className=bad?"bad":""};

/* ---------- GitHub: the key is the lock. Without write permission nothing on the website can change. ---------- */
const api=async(path,method="GET",body)=>{const r=await fetch(`https://api.github.com/repos/${gh.repo}${path}`,{method,cache:"no-store",headers:{Authorization:"Bearer "+gh.key,Accept:"application/vnd.github+json"},body:body&&JSON.stringify(body)});if(!r.ok)throw Error(r.status===401?"GitHub did not accept that access key.":r.status===404?"Repository or branch not found, or the key cannot see it.":r.status===403?"That key is not allowed to do this.":r.status===422||r.status===409?"The website changed while publishing. Please publish again.":"GitHub error "+r.status);return r.json()};
const b64=async b=>{const u=new Uint8Array(await b.arrayBuffer());let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
async function signIn(repo,branch,key){if(!/^[\w.-]+\/[\w.-]+$/.test(repo))throw Error("Write the repository as name/repository.");gh={repo,branch,key};try{const r=await api("");if(!r.permissions||!r.permissions.push)throw Error("This key can look but not change the website.");await api("/git/ref/heads/"+encodeURIComponent(branch))}catch(e){gh=null;throw e}
 try{localStorage.setItem("adminRepo",JSON.stringify({repo,branch}));sessionStorage.setItem("adminKey",key)}catch(e){}}
async function liveContent(){const f=await api("/contents/content.js?ref="+encodeURIComponent(gh.branch));const t=new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g,"")),c=>c.charCodeAt(0)));return JSON.parse(t.slice(t.indexOf("{"),t.lastIndexOf("}")+1))}
const walk=async(o,f)=>{for(const k in o){if(o[k]&&typeof o[k]==="object")await walk(o[k],f);else if(typeof o[k]==="string"&&o[k].startsWith("draft:"))o[k]=await f(o[k])}};
async function publish(){const out=structuredClone(D),tree=[],used=[];const head=(await api("/git/ref/heads/"+encodeURIComponent(gh.branch))).object.sha,base=(await api("/git/commits/"+head)).tree.sha;
 await walk(out,async s=>{const path=s.slice(6),blob=await Store.get("media",s);if(!blob)throw Error("A picture or video is missing. Please add it again: "+path);if(!used.includes(s)){say(`Uploading file ${used.length+1}…`);const r=await api("/git/blobs","POST",{content:await b64(blob),encoding:"base64"});tree.push({path,mode:"100644",type:"blob",sha:r.sha});used.push(s)}return path});
 tree.push({path:"content.js",mode:"100644",type:"blob",content:"window.PORTFOLIO = "+JSON.stringify(out,null,2)+";\n"});
 const t=await api("/git/trees","POST",{base_tree:base,tree}),c=await api("/git/commits","POST",{message:"Update portfolio",tree:t.sha,parents:[head]});await api("/git/refs/heads/"+encodeURIComponent(gh.branch),"PATCH",{sha:c.sha,force:false});
 D=out;await Store.del("kv","content")}

/* ---------- drafts ---------- */
let timer;const save=()=>{clearTimeout(timer);timer=setTimeout(async()=>{try{await Store.put("kv","content",D);say("Draft saved on this computer. Visitors see it after you publish.")}catch(e){say("Could not save the draft. Browser storage may be full.",1)}},250)};
async function addFile(f){if(/\.apk$/i.test(f.name)){if(f.size>35*1048576)throw Error(f.name+" is over 35 MB. Put it on Google Drive, share it with \"Anyone with the link\", and paste that link in the APK link box instead.");const h=new Uint8Array(await f.slice(0,2).arrayBuffer());if(h[0]!==80||h[1]!==75)throw Error(f.name+" is not a working APK file.");const src=`draft:media/${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}.apk`;await Store.put("media",src,new Blob([f],{type:"application/vnd.android.package-archive"}));return{type:"apk",src,size:f.size}}
 const type=f.type.startsWith("video")?"video":"image";let b=f;
 if(type==="image"&&!/gif|svg/.test(f.type)){try{const im=await createImageBitmap(f),k=Math.min(1,1600/Math.max(im.width,im.height)),c=el("canvas",{width:im.width*k,height:im.height*k}),g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);b=await new Promise(r=>c.toBlob(r,"image/jpeg",.86))}catch(e){throw Error("This picture could not be opened: "+f.name)}}
 if(b.size>25e6)throw Error(f.name+" is over 25 MB. Upload it to YouTube and paste the link instead.");
 const ext=b.type==="image/jpeg"?"jpg":({"image/gif":"gif","image/svg+xml":"svg","video/mp4":"mp4","video/webm":"webm"})[b.type];if(!ext)throw Error("Please use JPG, PNG, GIF, MP4 or WebM: "+f.name);
 const src=`draft:media/${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}.${ext}`;await Store.put("media",src,b);return{type,src}}

/* ---------- forms ---------- */
const ENG=[["unity","Unity"],["roblox","Roblox"],["godot","Godot"],["cocos","Cocos"]];
const SECT={projects:["Projects","project",[["title","Name"],["engine","Engine","select"],["tag","Short label, like Puzzle or Multiplayer racing"],["description","Description","area"],["featured","Show large with phone screens (needs screenshots or a video)","check"],["cover","Cover picture","file"],["media","Screenshots and videos","files"],["apk","APK file, up to 35 MB","apk"],["apkUrl","Or an APK link, for bigger files (Google Drive works)"],["github","Source code link"],["video","Demo or store link"],["links","More links, one per line: Name | https://…","links"]]],
 experience:["Experience","job",[["title","Job title"],["place","Company"],["dates","Dates"]]],education:["Education","entry",[["title","Degree"],["place","School"],["dates","Result or dates"]]],skills:["Skills","group",[["title","Group"],["description","Skills"]]],awards:["Achievements","achievement",[["title","Name"],["description","Details"]]],languages:["Languages","language",[["title","Language"]]],interests:["Interests","interest",[["title","Interest"]]]};
const PROF=[["name","Name"],["role","Job title"],["status","Availability message"],["bio","About you","area"],["bands","Bands I love (separate with commas)"],["news","Extra news headlines (one per line)","area"],["greeting","First thing your guide says (leave empty for the default)","area"],["photo","Photo","file"],["email","Email"],["phone","Phone"],["showPhone","Show phone number on the website and resume","check"],["location","Location"],["linkedin","LinkedIn link"],["github","GitHub link"],["instagram","Instagram link"],["facebook","Facebook link"]];
const thumb=async m=>{const e=el(m.type==="video"?"video":"img",{src:await Store.url(m.src),muted:true,alt:""});return e};
function field(o,[k,l,t]){const id="f"+(++uid),w=el("div"),lab=el("label",{htmlFor:id,textContent:l});
 if(t==="check"){const i=el("input",{id,type:"checkbox",checked:!!o[k],onchange(){o[k]=i.checked;save()}});lab.className="check";lab.prepend(i);w.append(lab);return w}
 if(t==="file"||t==="files"){const box=el("div",{className:"files"}),many=t==="files",i=el("input",{id,type:"file",multiple:many,accept:many?"image/*,video/mp4,video/webm":"image/*"});
  const draw=async()=>{const list=many?o[k]||[]:o[k]?[{type:"image",src:o[k]}]:[];box.replaceChildren(...await Promise.all(list.map(async(m,n)=>el("figure",{},await thumb(m),el("button",{type:"button",className:"mini",textContent:"Remove",onclick(){many?o[k].splice(n,1):delete o[k];save();draw()}})))))};
  i.onchange=async()=>{for(const f of i.files)try{const m=await addFile(f);many?(o[k]=o[k]||[]).push(m):o[k]=m.src}catch(e){alert(e.message)}i.value="";save();draw()};draw();w.append(lab,i,box);return w}
 if(t==="apk"){const box=el("div",{className:"tools"}),i=el("input",{id,type:"file",accept:".apk,application/vnd.android.package-archive"}),draw=()=>box.replaceChildren(...(o.apk?[el("span",{textContent:`APK added, ${((o.apkSize||0)/1048576).toFixed(1)} MB`}),el("button",{type:"button",textContent:"Remove",onclick(){delete o.apk;delete o.apkSize;save();draw()}})]:[]));
  i.onchange=async()=>{const f=i.files[0];if(f)try{if(!/\.apk$/i.test(f.name))throw Error("Please choose an .apk file.");const m=await addFile(f);o.apk=m.src;o.apkSize=m.size;save()}catch(e){alert(e.message)}i.value="";draw()};draw();w.append(lab,i,box);return w}
 let i;if(t==="select"){i=el("select",{id},...ENG.map(([v,n])=>el("option",{value:v,textContent:n})));i.value=o[k]||"unity";i.onchange=()=>{o[k]=i.value;save()}}
 else if(t==="links"){i=el("textarea",{id,value:(o.links||[]).map(x=>x.label+" | "+x.url).join("\n")});i.oninput=()=>{o.links=i.value.split("\n").map(s=>{const p=s.split("|");return{label:p[0].trim(),url:p.slice(1).join("|").trim()}}).filter(x=>x.url);save()}}
 else{i=el(t==="area"?"textarea":"input",{id,value:o[k]||""});i.oninput=()=>{o[k]=i.value;save()}}
 w.append(lab,i);return w}
function panel(openAt){const p=$("#panel");p.replaceChildren();document.querySelectorAll("#tabs button").forEach(b=>b.setAttribute("aria-current",b.dataset.t===tab));
 if(tab==="profile"){p.append(el("h2",{textContent:"Profile and contact"}),...PROF.map(f=>field(D.profile,f)));return}
 const[title,one,fs]=SECT[tab],a=D[tab]=D[tab]||[],again=i=>{save();panel(i)};
 p.append(el("h2",{textContent:title}),el("button",{className:"btn small",textContent:"Add "+one,onclick(){a.unshift(tab==="projects"?{title:"New project",engine:"unity"}:{title:"New "+one});again(0)}}));
 if(a.length>1)p.append(el("p",{className:"hint",textContent:tab==="projects"?"Drag the dots to change the order. Each island on the website shows its projects in this order.":"Drag the dots to change the order."}));
 a.forEach((x,i)=>{const s=el("summary",{},x.title||"Untitled",el("small",{textContent:[tab==="projects"?(ENG.find(e=>e[0]===x.engine)||[])[1]:x.place,x.hidden?"hidden from website":""].filter(Boolean).join(", ")}));
  const body=el("div"),d=el("details",{className:x.hidden?"off":"",open:i===openAt},s,body);const fill=()=>{if(!body.childNodes.length)body.append(...fs.map(f=>field(x,f)),el("div",{className:"tools"},
   el("button",{type:"button",textContent:"Move up",disabled:!i,onclick(){a.splice(i-1,0,a.splice(i,1)[0]);again(i-1)}}),el("button",{type:"button",textContent:"Move down",disabled:i===a.length-1,onclick(){a.splice(i+1,0,a.splice(i,1)[0]);again(i+1)}}),
   el("button",{type:"button",className:"danger",textContent:"Delete",onclick(){if(confirm(`Delete "${x.title}"?`)){a.splice(i,1);again()}}})))};d.ontoggle=()=>d.open&&fill();if(d.open)fill();
  /* hide and show without opening the item */
  const eye=el("button",{type:"button",className:"btn small eye"+(x.hidden?"":" blue"),textContent:x.hidden?"Unhide":"Hide",title:x.hidden?"Put it back on the website":"Keep it here, but take it off the website",onclick(){x.hidden?delete x.hidden:x.hidden=true;const o=d.open,y=scrollY;again(o?i:undefined);scrollTo({top:y,behavior:"instant"});const n=document.querySelectorAll("#panel .eye")[i];n&&n.focus({preventScroll:true})}});eye.setAttribute("aria-label",eye.textContent+" "+(x.title||"this item"));
  const row=el("div",{className:"item"}),grip=el("button",{type:"button",className:"grip",title:"Drag to move",innerHTML:'<svg viewBox="0 0 12 20" width="12" height="20" aria-hidden="true" fill="currentColor"><circle cx="3" cy="3" r="2"/><circle cx="9" cy="3" r="2"/><circle cx="3" cy="10" r="2"/><circle cx="9" cy="10" r="2"/><circle cx="3" cy="17" r="2"/><circle cx="9" cy="17" r="2"/></svg>'});
  grip.setAttribute("aria-label",`Move ${x.title||"this item"}, position ${i+1} of ${a.length}. Drag, or press the up and down arrow keys`);row.item=x;row.append(grip,d,eye);p.append(row);
  grip.onpointerdown=e=>{if(e.button)return;e.preventDefault();drag(row,e,()=>{const n=[...p.querySelectorAll(".item")].map(r=>r.item);if(n.some((v,k)=>v!==a[k])){a.splice(0,a.length,...n);const y=scrollY;again();scrollTo({top:y,behavior:"instant"})}})};
  grip.onkeydown=e=>{const to=i+(e.key==="ArrowUp"?-1:e.key==="ArrowDown"?1:0);if(to===i||to<0||to>=a.length)return;e.preventDefault();a.splice(to,0,a.splice(i,1)[0]);again();const g=document.querySelectorAll("#panel .grip")[to];g.focus();g.scrollIntoView({block:"nearest"})}})}
/* drag a row with a mouse or a finger; the others make room, and the page scrolls near its edges */
function drag(row,e,done){const list=row.parentNode,id=e.pointerId,top0=row.getBoundingClientRect().top;list.querySelectorAll("details[open]").forEach(d=>d.open=false);scrollBy({top:row.getBoundingClientRect().top-top0,behavior:"instant"});
 let y=e.clientY,off=y-row.getBoundingClientRect().top,raf=0,over=false;row.classList.add("drag");
 const place=()=>{row.style.transform="";let n,moved=true;const mid=y-off+row.offsetHeight/2;while(moved){moved=false;const nx=row.nextElementSibling,pv=row.previousElementSibling;
   if(nx&&nx.classList.contains("item")&&(n=nx.getBoundingClientRect(),mid>n.top+n.height/2)){list.insertBefore(nx,row);moved=true}else if(pv&&pv.classList.contains("item")&&(n=pv.getBoundingClientRect(),mid<n.top+n.height/2)){list.insertBefore(pv,row.nextSibling);moved=true}}
  row.style.transform=`translateY(${y-off-row.getBoundingClientRect().top}px)`};
 let last=performance.now();const tick=()=>{if(over)return;const now=performance.now(),k=Math.min(6,(now-last)/16.7);last=now;const h=innerHeight,v=y<130?-(130-y)/7:y>h-90?(y-h+90)/6:0;if(v){scrollBy({top:v*k,behavior:"instant"});place()}raf=requestAnimationFrame(tick)};
 const move=v=>{if(v.pointerId===id){y=v.clientY;place()}},end=v=>{if(v.pointerId!==id||over)return;over=true;cancelAnimationFrame(raf);removeEventListener("pointermove",move);removeEventListener("pointerup",end);removeEventListener("pointercancel",end);row.classList.remove("drag");row.style.transform="";done()};
 addEventListener("pointermove",move);addEventListener("pointerup",end);addEventListener("pointercancel",end);place();tick()}

/* ---------- backups, including files made by the old website ---------- */
const dataURL=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)}),toBlob=u=>{const m=/^data:([^;,]+);base64,(.*)$/s.exec(u);if(!m)throw Error("Bad file in backup");return new Blob([Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))],{type:m[1]})};
$("#backup").onclick=async()=>{const files={};await walk(structuredClone(D),async s=>{const b=await Store.get("media",s);if(b)files[s]=await dataURL(b);return s});const a=el("a",{href:URL.createObjectURL(new Blob([JSON.stringify({version:2,data:D,files})],{type:"application/json"})),download:"portfolio-backup.json"});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
async function load(j){if(j.version===2){for(const s in j.files)await Store.put("media",s,toBlob(j.files[s]));return j.data}
 if(!j.content)throw Error("This is not a portfolio backup.");
 const n=structuredClone(D),O=j.content,files={};for(const id in j.media||{})try{files[id]=await addFile(new File([toBlob(j.media[id].data)],j.media[id].name||id,{type:j.media[id].type}))}catch(e){console.warn(e)}
 if(j.profile)for(const k in j.profile)if(j.profile[k])n.profile[k]=j.profile[k];if(j.site&&j.site.status)n.profile.status=j.site.ticker||j.site.status;
 const norm=s=>(s||"").toLowerCase().replace(/[^a-z0-9]/g,"").replace("circlet","circulet").replace(/^sudoku$/,"sudoverse");
 for(const k of["experience","education","awards","skills","languages","interests"])if(Array.isArray(O[k]))n[k]=O[k].map(x=>{const r={title:x.title};if(x.hidden)r.hidden=true;if(k==="experience"||k==="education"){r.place=x.subtitle;r.dates=x.description}else{const d=[x.subtitle,x.description].filter(Boolean).join(". ");if(d)r.description=d}return r});
 const en=n.skills.find(x=>/engine/i.test(x.title));if(en)for(const e of["Godot","Cocos"])if(!(en.description||"").includes(e))en.description+=", "+e;
 if(Array.isArray(O.projects))n.projects=O.projects.map(x=>{const was=D.projects.find(y=>norm(y.title)===norm(x.title))||{},s=x.subtitle||"",media=(x.media||[]).map(m=>files[m.id]).filter(Boolean);const r={...was,title:was.title||x.title,engine:/roblox/i.test(s)?"roblox":/godot/i.test(s)?"godot":/cocos/i.test(s)?"cocos":was.engine||"unity",tag:was.tag||s,description:x.description&&x.description.length>(was.description||"").length?x.description:was.description||""};if(media.length)r.media=media;if(x.cover&&files[x.cover.id])r.cover=files[x.cover.id].src;for(const k of["github","video"])if(x[k])r[k]=x[k];if(x.links&&x.links.length)r.links=x.links;if(x.hidden)r.hidden=true;else delete r.hidden;return r});
 return n}
$("#restore").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f||!confirm("Replace the current draft with this backup?"))return;try{D=await load(JSON.parse(await f.text()));save();panel();say("Backup loaded. Check it with Preview draft.")}catch(x){say("That backup could not be loaded. "+x.message,1)}};

/* ---------- start ---------- */
const gate=$("#gate"),repo=$("#repo"),branch=$("#branch"),key=$("#key");try{const r=JSON.parse(localStorage.getItem("adminRepo"));if(r){repo.value=r.repo;branch.value=r.branch}}catch(e){}
async function open(){gate.hidden=true;$("#shell").hidden=false;if(!D){let d=null;try{d=await Store.get("kv","content")}catch(e){}if(d){D=d;say("Continuing your saved draft.")}else D=gh?await liveContent():structuredClone(window.PORTFOLIO)}
 $("#tabs").replaceChildren(...[...Object.entries(SECT).map(([k,v])=>[k,v[0]]),["profile","Profile"]].map(([k,n])=>{const b=el("button",{textContent:n,onclick(){tab=k;panel()}});b.dataset.t=k;return b}));panel()}
let then=null;
gate.onsubmit=async e=>{e.preventDefault();$("#gmsg").textContent="Checking…";try{await signIn(repo.value.trim(),branch.value.trim(),key.value.trim());key.value="";$("#gmsg").textContent="";await open();if(then){then=null;say("Signed in. Press Publish again to put your draft live.")}}catch(x){$("#gmsg").textContent=x.message}};
$("#cancel").onclick=()=>{then=null;open()};
$("#publish").onclick=async()=>{if(!gh){then=1;gate.hidden=false;$("#cancel").hidden=false;$("#shell").hidden=true;return}if(!confirm("Publish this draft to the public website?"))return;const b=$("#publish");b.disabled=true;clearTimeout(timer);try{say("Publishing…");await publish();panel();say("Published. The website updates in about a minute.")}catch(e){save();say("Not published. "+e.message,1)}b.disabled=false};
if(local)return open();
let k=null;try{k=sessionStorage.getItem("adminKey")}catch(e){}
if(k&&repo.value)try{await signIn(repo.value,branch.value,k);return await open()}catch(e){}
gate.hidden=false;
})();
