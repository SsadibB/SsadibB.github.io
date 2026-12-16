/* Private draft storage, kept in this browser only. Used by admin.html and index.html?preview */
window.Store=(()=>{
  const open=()=>new Promise((ok,no)=>{const r=indexedDB.open("samirulAdmin",1);r.onupgradeneeded=()=>{r.result.createObjectStore("kv");r.result.createObjectStore("media")};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const run=async(s,mode,f)=>{const db=await open();return new Promise((ok,no)=>{const t=db.transaction(s,mode),q=f(t.objectStore(s));t.oncomplete=()=>{db.close();ok(q.result)};t.onerror=t.onabort=()=>{db.close();no(t.error)}})};
  const cache={};
  return{get:(s,k)=>run(s,"readonly",o=>o.get(k)),put:(s,k,v)=>run(s,"readwrite",o=>o.put(v,k)),del:(s,k)=>run(s,"readwrite",o=>o.delete(k)),
    /* files not published yet are stored here and referenced as "draft:<path>" */
    async url(src){if(!src||!src.startsWith("draft:"))return src;if(cache[src])return cache[src];const b=await this.get("media",src);return b?cache[src]=URL.createObjectURL(b):""}};
})();
