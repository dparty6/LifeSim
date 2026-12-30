// Keep existing small towns in localStorage. Large towns use an IndexedDB record
// with a small per-slot pointer. Commit the record before publishing the pointer.
const TownSlots=(()=>{
 const active=Number(localStorage.getItem("lifesim-preview501-slot"))||1;
 const key=n=>"lifesim-preview501-v1"+(n===1?"":"-s"+n);
 const prefix="town-db:",source=localStorage.getItem(key(active));
 let expected=source,pointer=source?.startsWith(prefix)?source:null,initial,db,latest,pending;
 async function access(id,value){
  db??=await new Promise((resolve,reject)=>{
   const req=indexedDB.open("lifesim-preview501-towns",1);
   req.onupgradeneeded=()=>req.result.createObjectStore("towns");
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  return new Promise((resolve,reject)=>{
   const tx=db.transaction("towns",value===undefined?"readonly":"readwrite"),store=tx.objectStore("towns");
   const req=value===undefined?store.get(id):value===null?store.delete(id):store.put(value,id);
   tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error);
  });
 }
 async function install(n,raw){
  const slot=key(n);
  if(!Number.isInteger(n)||n<1||n>6||n===active||localStorage.getItem(slot)!==null)throw Error("Choose another slot. This one is occupied.");
  if(raw.length<1500000)try{localStorage.setItem(slot,raw);return}catch(e){if(e.name!=="QuotaExceededError")throw e}
  const id=prefix+crypto.randomUUID();
  await access(id,raw);
  try{
   if(localStorage.getItem(slot))throw Error("Another tab filled this slot.");
   if(await access(id)!==raw)throw Error("Could not verify the saved copy.");
   if(localStorage.getItem(slot)!==null)throw Error("Another tab filled this slot.");
   localStorage.setItem(slot,id);
  }catch(e){await access(id,null);throw e}
 }
 function write(raw){
  if(pointer){
   if(localStorage.getItem(key(active))!==pointer)throw Error("Slot changed in another tab.");
   if(latest!==raw){
    latest=raw;
    pending=access(pointer,raw).catch(e=>{latest=null;toast("Could not save town. Export a backup now.");throw e});
    pending.catch(()=>{});
   }
   return;
  }
  if(localStorage.getItem(key(active))!==expected)throw Error("Slot changed in another tab. Export a backup before reloading.");
  localStorage.setItem(key(active),raw);expected=raw;
 }
 function reset(){
  localStorage.removeItem(key(active));if(pointer)access(pointer,null).catch(()=>{});
 }
 async function start(){
  if(pointer){
   initial=await access(pointer);
   if(!initial||!Array.isArray(JSON.parse(initial)?.people))throw Error("Missing stored town");
  }else initial=source;
  const script=document.createElement("script");
  script.textContent=document.getElementById("simulation").textContent;
  document.body.append(script);script.remove();
  for(const name of ["web499","town499","cloud499"]){
   await new Promise((resolve,reject)=>{
    const el=document.createElement("script");el.onload=resolve;el.onerror=reject;
    el.src="./"+name+".js?rev=22";document.body.append(el);
   });
  }
 }
 return {active,key,install,reset,write,start,read:()=>initial,flush:()=>pending};
})();
TownSlots.start().catch(()=>{
 const panel=document.createElement("dialog");
 panel.textContent="LifeSim couldn’t open web slot "+TownSlots.active+". Retry loading or switch slots. Your saved copy has not been reset.";
 for(const n of [1,2,3]){
  const b=document.createElement("button");b.textContent=n===TownSlots.active?"Retry":"Open slot "+n;
  b.onclick=()=>{localStorage.setItem("lifesim-preview501-slot",String(n));location.reload()};
  panel.append(b);
 }
 document.body.append(panel);panel.showModal();
});
