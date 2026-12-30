window.lifeFirebase={"projectId":"lifesim-b0d36","appId":"1:476525637554:web:2698db8499a732a7897eab","authDomain":"lifesim-b0d36.firebaseapp.com","apiKey":"AIzaSyCUBVSeujZRupzk2qS6XiIsW9z_L7qV_EE"};
// Android slots are read-only. Web snapshots have their own Firestore IDs.
const CloudMenu=(()=>{
 "use strict";
 const {page,btn,el}=Life;
 const decode=v=>typeof v==="string"?JSON.parse(v):v;
 const num=(x,d=0)=>Number.isFinite(x)?x:d;
 const meter=x=>Math.max(0,Math.min(100,100*num(x,.9)));
 const point=(lat,lng)=>Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=85.05&&Math.abs(lng)<=180?{lat,lng}:null;
 function convert(o){
  if(!o||o.app!=="lifesim")throw Error("Select a LifeSim backup.");
  const a=decode(o.state);
  if(a?.shared501!=null&&a.shared501!==1)throw Error("Unsupported shared save version. Update LifeSim before importing.");
  if(o.web===1){
   if(!a||!Array.isArray(a.people)||!Number.isFinite(a.minutes)||a.people.some(p=>!p||!point(p.lat,p.lng)))throw Error("Invalid web town.");
   delete a.syncId500;return a;
  }
  if(!Array.isArray(a?.characters)||!a.characters.length)throw Error("This Android save has no playable characters.");
  const ids=new Set(),people=[],threads=[],homes={},places=[],pets=[],rels=[],messages=new Set();
  const town={name:String(a.district475?.town501||"Town").slice(0,48),shared501:1,trackDraft501:a.trackDraft501,replay501:a.replay501,people,homes,places,threads,pets,rels,minutes:num(a.gameMinutes,480),speed:0,funds:num(a.funds),clockOff:num(a.clockOff,-5),clockSet:!!a.clockSet};
  const layouts=decode(o.homes||"{}");
  function history(h,key){
   const versions=[];
   function plan(input){
    try{const data=decode(input);if(data?.v>=2&&hbFromJson(data))return data}catch{}
   }
   const draft=plan(h.draft);if(draft)homes["draft-"+key]=draft;
   if(Array.isArray(h.versions))for(const item of h.versions.slice(-12).reverse()){
    const data=plan(item?.data);
    if(data)versions.push({data,label:String(item.label||"Saved plan"),at:num(item.at501,num(item.day)*1440),notes:item.notes||{}})
   }
   trimHistory501(versions);return {versions,notes:h.notes||{},turn:Math.abs(Math.round(num(h.turn)))%4}
  }
  for(const c of a.characters){
   const home=point(c.homeLat,c.homeLng);
   if(!home||!Number.isSafeInteger(c.id)||ids.has(c.id))throw Error("Invalid Android character or home.");
   ids.add(c.id);
   const gender=({MALE:"M",FEMALE:"F"})[c.gender]||"A",look=androidLook(c);
   const p={id:c.id,name:String(c.name||"Resident"),...home,home,look,gender:GENDERS.find(row=>row[1]===gender)[0],age:num(c.age,25),
    orient:({STRAIGHT:"Straight",GAY:"Gay / lesbian",BI:"Bisexual",PAN:"Pansexual",BISEXUAL:"Bisexual",PANSEXUAL:"Pansexual",ASEXUAL:"Asexual"})[c.orient]||"",
    homeName:c.homeName||"Home",homeAddr:c.homeAddress||"",work:point(c.workLat,c.workLng),workName:c.workName||"",workAddr:c.workAddress||"",
    money:num(c.money),wage:num(c.wage),job:Object.hasOwn(JOBMAP,c.job)?c.job:"OFFICE",jobLevel:num(c.jobLevel),daysWorked:num(c.daysWorked),
    health:meter(c.health),energy:meter(c.energy),hunger:meter(c.hunger),fun:meter(c.fun),fuel:num(c.fuel,1),fav:!!c.fav,
    mode:MODES.find(m=>m.toUpperCase()===c.mode)||"Walk",traits:String(c.traits||"").split(",").filter(k=>TRAITS.some(t=>t[0]===k)),coffee:!!c.coffee};
   const pos=c.here501||c.tourPos494||c.connected473?.livePos;
   if(pos&&point(pos.lat,pos.lon))Object.assign(p,point(pos.lat,pos.lon));
   const commands=c.connected473?.commands;
   if(Array.isArray(commands)&&commands.length&&commands.length<=12&&commands.every(j=>
     j?.mode==="CAR"&&typeof j.name==="string"&&point(j.lat,j.lon)&&Number.isFinite(j.duration)&&
     Object.keys(j).every(k=>["name","lat","lon","mode","duration","until"].includes(k)))){
    p.driveQueue501=commands.map(j=>({...j}))
   }
   p.xp=Object.fromEntries("COOKING FITNESS MUSIC READING GARDENING ART VIDEOGAMES CYCLING RUNNING BAKING FISHING WRITING PHOTOGRAPHY CRAFTS".split(" ").map((k,i)=>[k,Math.max(0,num(+String(c.xp||"").split(",")[i]))]));
   p.items=Array.isArray(c.items501)?c.items501.filter(v=>typeof v==="string"):String(c.items||"").split(",").filter(Boolean);
   if(Array.isArray(c.connected473?.album485))p.travelPhotos=c.connected473.album485.slice(-36).reverse().filter(photo=>Array.isArray(photo?.faces)).map(photo=>{
    const names=Array.isArray(photo.subjects501)?photo.subjects501:String(photo.names||"").split(", ");
    return {id:photo.id,at:num(photo.t),label:String(photo.caption||"Group photo"),place:String(photo.place501||""),faces:photo.faces.slice(0,24).map((look,i)=>({name:String(names[i]||"Guest"),look:androidLook(look)}))}
   });
   p.familyIds=Array.isArray(c.connected473?.familyChatIds)?c.connected473.familyChatIds.filter(id=>id!==c.id):[];
   p.schoolBus501=c.connected473?.bus!==false;
   p.garage501=Array.isArray(c.connected473?.garage)?c.connected473.garage:[];
   for(const k of ["carModel","shift","hobby","partJob","partBiz","partShift","trainLevel","trainUntil","goal","goalDone"])if(c[k]!=null)p[k]=c[k];
   if(c.carOwner>=0)p.carOwner=c.carOwner;
   p.carBody=num(c.body,-1);p.carPaint=num(c.paint,-1);
   p.pass500=num(c.connected473?.travel498?.until);
   if(c.workBiz)p.workBiz=String(c.workBiz);
   if(c.schedule?.length)p.sched=c.schedule.filter(x=>Number.isFinite(x.start)&&x.days).map(x=>({s:x.start,k:x.kind,b:x.biz||undefined,d:x.days}));
   if(Array.isArray(c.dayPlans))p.dayPlans=Object.fromEntries(c.dayPlans.filter(d=>Number.isInteger(d.day)&&Array.isArray(d.items)).map(d=>[d.day,d.items.map(x=>({s:x.start,k:x.kind,b:x.biz||undefined,d:127}))]));
   people.push(p);
   for(const h of c.connected473?.cottages491||[]){
    const loc=point(h.lat,h.lon);
    if(!loc||!h.id)continue;
    const original=String(h.id),id=/^[a-zA-Z0-9_-]{1,100}$/.test(original)&&!town.retreats?.some(q=>q.id===original)?original:crypto.randomUUID(),key="vac-"+id;
    (town.retreats??=[]).push({...history(h,key),rooms492:h.rooms492||{},rentals:(Array.isArray(h.calendar)?h.calendar:[]).filter(r=>r?.rent&&Number.isFinite(r.start)&&r.end>r.start&&Number.isFinite(r.end)),id,key,owner:p.id,...loc,androidId:String(h.id),name:String(h.name||"Vacation home"),price:Number(h.price)||1200,view:String(h.view||"Water"),food:Math.max(0,Number(h.food)||0),...Object.fromEntries(["Spare clothes","Pet supplies"].map(k=>[k,Math.max(0,Number(h[k])||0)]))});
    if(h.plan){
     const plan=decode(h.plan);
     if(plan&&hbFromJson(plan))homes[key]=plan;
    }else if(h.price){homes[key]=hbToJson(Life.vacationLayout(Number(h.price)))}
   }
   const coord=hbKey(p),key=c.unit492||coord;
   if(Object.hasOwn(layouts,key)){const raw=decode(layouts[key]);if(raw&&hbFromJson(raw))homes[c.unit492?"unit-"+c.unit492:coord]=raw}
  }
  const first=people[0];town.cam={lng:first.lng,lat:first.lat,z:16};town.mainId=ids.has(a.district475?.player)?a.district475.player:first.id;
  for(const q of a.businesses||[]){
   if(!point(q.lat,q.lng)||!q.id||!Object.hasOwn(BT,q.type))continue;
   places.push({id:String(q.id),name:String(q.name||q.type),x:q.lng,y:q.lat,type:q.type,kind:kindOfType(q.type),owner:ids.has(q.owner)?q.owner:null});
   const z=places.at(-1);
   if(q.hm===2)z.hrMode=2;
   if(q.hm===1&&q.ho>=0&&q.ho<24&&q.hc>q.ho&&q.hc<=q.ho+24)Object.assign(z,{hrMode:1,hrOpen:num(q.ho,9),hrClose:num(q.hc,17)});
   if(q.type==="HOTEL")Object.assign(z,{rate:num(q.rt,90),rateSum:num(q.rs),rateN:num(q.rn),dirty:num(q.dy),reviews:String(q.rv||"")});
  }
  for(const q of a.pets||[])if(ids.has(q.owner)&&PETKINDS.some(k=>k[0]===q.kind))
   pets.push({id:q.id,care501:a.district475?.animals?.[q.id]||{},paw:q.paw491||{},owner:q.owner,name:String(q.name),kind:q.kind,hunger:num(q.hunger,.9),happy:num(q.happy,.8),born:num(q.born)});
  for(const r of a.relations||[])if(ids.has(r.a)&&ids.has(r.b)){
   const k=r.married?"SPOUSE":r.kind;
   rels.push({a:r.a,b:r.b,k:RELK.some(row=>row[0]===k)?k:"RELATIVE",bond:num(r.bond,50)});
  }
  const by501=new Map(a.characters.map(c=>[c.id,c.connected473]));
  for(const c of a.characters)for(const m of c.connected473?.texts||[]){
   const mid=m.mid||JSON.stringify([m.by,m.ids,m.kind501,m.t,m.text]);if(!ids.has(m.by)||messages.has(mid))continue;
   const members=[...new Set(String(m.ids).split(",").map(Number))].sort((a,b)=>a-b);
   if(members.length<2||!members.includes(m.by)||!members.every(id=>ids.has(id)))continue;
   messages.add(mid);
   const key=members.join(",");const kind=["Family","Group",""].includes(m.kind501)?m.kind501:members.length>2?"Group":"";let t=threads.find(t=>t.key===key&&t.kind===kind);
   if(!t){t={ids:members,key,style500:a.district475?.chatStyles?.[key]||"Automatic",kind,log:[],pins:[],mute:[],unread:[]};threads.push(t)}
   if(Array.isArray(m.unread501))t.unread=m.unread501.filter(id=>members.includes(id));
   for(const member of members){
    const prefs=by501.get(member);
    for(const [field,flag] of [["pins","pinnedThreads"],["mute","muted"]]){
     if(prefs?.[flag]?.[key]&&!t[field].includes(member))t[field].push(member);
    }
   }
   const seen=Object.fromEntries(members.filter(id=>m.seen?.[id]===true).map(id=>[id,true]));
   t.log.push({mid:m.mid||crypto.randomUUID(),typed:!!m.typed,replyTo:m.replyTo,seen,place501:String(m.place501||"").slice(0,90),by:m.by,text:String(m.text||""),at:num(m.t),quote:String(m.quote||""),photo:!!m.selfie,react:Object.fromEntries(Object.entries(m.reactions||{}).filter(([id,v])=>members.includes(+id)&&typeof v==="string"))});
  }
  threads.forEach(t=>{t.log.sort((m,n)=>m.at-n.at);t.log=t.log.slice(-150);const last=t.log.at(-1);if(last&&!t.unread.length)t.unread=t.ids.filter(id=>id!==last.by&&!last.seen[id])});
  town.blocks492=[];
  for(const block of a.district475?.buildings492||[]){
   const pos=point(block.lat,block.lon);if(!pos||!block.id||!Array.isArray(block.units))continue;
   const units=[];
   for(const u of block.units){
    if(!u?.id)continue;
    const key="unit-"+u.id;
    const item={key,name:String(u.name||"Apartment"),floor:num(u.floor,1),rent:Math.max(0,num(u.rent,90)),pets:u.pets!==false,
     keys:Object.fromEntries(Object.entries(u.keys||{}).filter(([k,v])=>ids.has(Number(k))&&v===true)),repair:!!u.repair,mail:num(u.mail),parcels:num(u.parcels),lastDay:num(u.lastDay,-1),deposit:Math.max(0,num(u.deposit)),arrears:Math.max(0,num(u.arrears)),next:num(u.next,Math.floor(town.minutes/1440)+7)};
    for(const field of ["payer","condo"])if(ids.has(u[field]))item[field]=u[field];
    Object.assign(item,history(u,key));units.push(item);
    if(!homes[key]&&Object.hasOwn(layouts,u.id)){const raw=decode(layouts[u.id]);if(raw&&hbFromJson(raw))homes[key]=raw}
   }
   if(units.length)town.blocks492.push({...pos,id:String(block.id),name:String(block.name||"Apartments"),owner:block.owner,quiet:block.quiet!==false,auto:block.auto!==false,events:!!block.events,lift:!!block.lift,units});
  }
  importDistrict(o,a,town,decode,point,num);
  importCivic(o,a,town,decode,point,num);
  return town;
 }
 const slotKey=TownSlots.key;
 const freeSlot=()=>[1,2,3,4,5,6].find(n=>n!==SLOT&&!localStorage.getItem(slotKey(n)));
 async function playCopy(town,n){
  if(!n||localStorage.getItem(slotKey(n)))throw Error("No empty slot available. Your current town has been kept.");
  town.set={palette:SET.palette,theme:SET.theme,h24:SET.h24,...town.set};
  TownSlots.write(saveSnapshot());await TownSlots.flush();
  await TownSlots.install(n,JSON.stringify(town));
  localStorage.setItem("lifesim-slot",String(n));
  try{sessionStorage.setItem("loadedCopy",String(n))}catch{}
  const url=new URL(location.href);url.searchParams.delete("cloud");url.searchParams.set("town",String(n));
  resetting=true;location.replace(url.href);
 }
 // Match only unambiguous residents. No Android write or town replacement.
 function identity(p,npc){
  return JSON.stringify(npc?["npc",p.name,p.gender,p.home?.lat,p.home?.lng]:["person",p.id,p.name])
 }
 function residents(town){
  const index=new Map();
  for(const [rows,npc] of [[town.people,false],[town.npcs,true]])for(const p of rows||[]){
   const k=identity(p,npc);
   index.set(k,index.has(k)?null:p)
  }
  return index;
 }
 function matchingLooks(town){
  const current=residents(state),changes=[];
  for(const [k,source] of residents(town)){
   const p=current.get(k);if(!p||!source||!p.look||!source.look)continue;
   if(Object.keys({...p.look,...source.look}).every(key=>(p.look[key]??0)===(source.look[key]??0)))continue;
   changes.push({k,p,look:source.look})
  }
  return changes;
 }
 function reviewLooks(rows,undo,back){
  const body=page(undo?"Undo appearance repair":"Repair appearances",back);
  body.append(el("p","","Web slot "+SLOT+" · Current → "+(undo?"Previous":"Android")+". Only checked looks will change. Uncheck anyone you customized here. Town progress and cloud slots stay intact."));
  const picks=new Set(rows),list=el("div","lookList"),status=el("small");
  const toggle=btn(body,"Clear selection",()=>{
   const all=picks.size===rows.length;
   for(const x of list.querySelectorAll("input"))if(x.checked===all)x.click()
  });
  const apply=btn(body,"",async()=>{
   if(!picks.size)return;
   const current=residents(state),selected=rows.filter(r=>picks.has(r)&&current.get(r.k)===r.p);
   if(selected.length!==picks.size){status.textContent="Residents changed. Please reopen this preview.";return}
   const previous=state.lookUndo,changes=selected.map(({k,p,look})=>({k,old:p.look,next:look}));
   const speed=state.speed;state.speed=0;
   body.closest("dialog").querySelectorAll("button,input").forEach(x=>x.disabled=true);
   try{
    state.lookUndo=undo?previous.filter(item=>!selected.some(r=>r.k===item.k)):changes;
    for(const r of selected)r.p.look=r.look;
    status.textContent="Saving appearances…";
    TownSlots.write(saveSnapshot());await TownSlots.flush();
    resetting=true;location.reload();
   }catch(e){
    state.speed=speed;state.lookUndo=previous;
    for(const item of changes)current.get(item.k).look=item.old;
    body.closest("dialog").querySelectorAll("button,input").forEach(x=>x.disabled=false);
    status.textContent="Couldn’t save the repair. Check available browser storage."
   }
  },true);
  function count(){
   toggle.textContent=picks.size===rows.length?"Clear selection":"Select all";
   apply.textContent=(undo?"Restore previous looks":"Apply Android looks")+" · "+picks.size;
   apply.disabled=!picks.size
  }
  for(const r of rows){
   const line=el("label"),check=el("input");check.type="checkbox";check.checked=true;
   check.onchange=()=>{if(check.checked)picks.add(r);else picks.delete(r);count()};
   line.append(check,el("span","",r.p.name),faceCanvas(r.p.look,104),el("span","","→"),faceCanvas(r.look,104));list.append(line)
  }
  body.append(status,list);count()
 }
 function addUndo(body){
  if(!state.lookUndo?.length)return;
  const current=residents(state),rows=[];
  for(const item of state.lookUndo){
   const p=current.get(item.k);
   if(p&&JSON.stringify(p.look)===JSON.stringify(item.next))rows.push({k:item.k,p,look:item.old})
  }
  if(rows.length)btn(body,"Undo appearance repair",()=>reviewLooks(rows,true,open))
 }

 function preview(o){
  const town=convert(o),body=page("Import a copy",open);
  body.append(el("p","",String(town.name||"Town")+" · "+dateText(town.minutes)+" · "+clockText(town.minutes)+" · Main: "+(town.people.find(p=>p.id===town.mainId)?.name||"Unassigned")));
  body.append(el("h3","",town.people.length+" people · "+(town.places||[]).length+" places · "+(town.pets||[]).length+" pets · "+(town.retreats||[]).length+" vacation homes"),
    el("p","",town.people.slice(0,5).map(p=>p.name).join(", ")));
  if(!o.web)body.append(el("small","",town.npcs.length+" townspeople · "+town.rail.lines.length+" rail lines · "+town.busLines.length+" bus routes · "+town.ferry.routes.length+" ferry routes · "+town.airfields.length+" airports · "+town.sigs.list.length+" traffic lights · "+town.landmarks.length+" landmarks · "+town.rides.length+" rides · "+town.blocks492.length+" apartment buildings · "+town.importCalls.length+" pending calls"),el("p","","Your copy starts paused. Named responders can resume calls. Some crews need fresh dispatch. Group trips, some tours, map details and property actions can differ on the web."));
  if(!o.web){
   const source=decode(o.state), residents=source.characters||[], calls=source.incidents||[];
   const warnings=[
    [residents.filter(c=>c.tour||c.vacation||c.trip||c.away>town.minutes||c.connected473?.trip485).length,"active trips to check for route or arrival changes"],
    [Math.max(0,calls.length-town.importCalls.length),"calls omitted or already closed"],
    [town.importCalls.filter(c=>!c.resp?.length).length,"calls awaiting dispatch"],
    [town.importCalls.reduce((n,c)=>n+c.resp.filter(r=>r.rigId<0).length,0),"responders without a matched vehicle"],
    [Math.max(0,residents.length-town.people.length),"residents omitted"],
    [Math.max(0,(source.pets||[]).length-town.pets.length),"pets without a matched owner"],
    [Math.max(0,(source.district475?.buildings492||[]).reduce((n,b)=>n+(b.units?.length||0),0)-town.blocks492.reduce((n,b)=>n+b.units.length,0)),"apartments without valid building data"],
    [residents.filter(c=>c.tour?.rent||c.tour?.car).length,"rental vehicles to check"],
    [residents.filter(c=>c.connected473?.bus!==false&&c.age>=5&&c.age<=17&&c.schedule?.some(s=>s.kind==="VISIT")).length,"student routes to recalculate on local roads"]
   ].filter(([n])=>n>0);
   if(warnings.length){
    body.append(el("h3","","Review before importing"));
    const list=el("ul","");
    for(const [n,label] of warnings)list.append(el("li","",n+" · "+label));
    body.append(list);
   }
   const changes=matchingLooks(town);
   if(changes.length)btn(body,"Repair appearances · "+changes.length,()=>reviewLooks(changes,false,()=>preview(o)),true);
   else body.append(el("small","","No appearance differences for matching residents in this web slot."));
  }
  body.append(el("small","","Choose a web slot below to finish importing and open this town. Your current slot stays intact."));
  let count=0;
  for(const n of [1,2,3,4,5,6])if((n<=3||!count)&&n!==SLOT&&!localStorage.getItem(slotKey(n))){
   count++;const activate=btn(body,"Import into web slot "+n,async()=>{
    activate.textContent="Saving and opening slot "+n+"…";for(const x of body.querySelectorAll("button"))x.disabled=true;
    try{
     await playCopy(town,n);
    }catch(e){resetting=false;activate.textContent="Import into web slot "+n;for(const x of body.querySelectorAll("button"))x.disabled=false;activate.after(el("p","","Could not import. "+e.message))}
   },true)
  }
  if(!count)body.append(el("p","","No empty slot. Export a backup before resetting a spare slot in Settings."));
 }
 let auth,lib,starting,user,accountView;
 async function ready(){
  if(!starting)starting=(async()=>{
   const base="https://www.gstatic.com/firebasejs/11.10.0/";
   const [core,authLib]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js")]);
   lib=authLib;
   const app=core.initializeApp(window.lifeFirebase);
   auth=lib.initializeAuth(app,{persistence:[lib.indexedDBLocalPersistence,lib.browserLocalPersistence],popupRedirectResolver:lib.browserPopupRedirectResolver});
   await auth.authStateReady();
   user=auth.currentUser;
   lib.onAuthStateChanged(auth,current=>{
    const changed=user?.uid!==current?.uid;
    user=current;
    if(changed&&accountView?.isConnected&&accountView.closest("dialog")?.open)open();
   });
  })();
  return starting;
 }
 const docs="https://firestore.googleapis.com/v1/projects/lifesim-b0d36/databases/(default)/documents";
 async function api(suffix,uid,body){
  if(!user||user.uid!==uid)throw Error("Please sign in again.");
  const token=await user.getIdToken();
  const response=await fetch(docs+suffix,{method:body?"POST":"GET",cache:"no-store",signal:AbortSignal.timeout(45000),headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
  if(response.status===404&&!body)return null;
  if(!response.ok)throw Error("Cloud request failed ("+response.status+"). Local saves are unchanged.");
  return response.json();
 }
 const path=(uid,key)=>"/saves/"+encodeURIComponent(uid)+"/slots/"+key;
 async function read(uid,key,progress){
  if(!/^[sw][1-3]$/.test(key))throw Error("Unknown slot");
  const url=path(uid,key),meta=await api(url,uid);
  if(!meta)throw Error("This cloud slot is empty.");
  const n=Number(meta.fields.n.integerValue);
  if(!Number.isInteger(n)||n<1||n>64)throw Error("Unsupported cloud save size.");
  const chunks=[];
  for(let i=0;i<n;i++){
   progress("Downloading part "+(i+1)+" of "+n+"…");
   const part=(await api(url+"c"+i,uid))?.fields?.d?.stringValue;
   if(!part)throw Error("Incomplete cloud save.");
   chunks.push(part);
  }
  if((await api(url,uid))?.updateTime!==meta.updateTime)throw Error("Save changed during download. Please retry.");
  progress("Unpacking town…");
  const bytes=chunks.map(s=>{const raw=atob(s),arr=new Uint8Array(raw.length);for(let i=0;i<arr.length;i++)arr[i]=raw.charCodeAt(i);return arr});
  return JSON.parse(await new Response(new Blob(bytes).stream().pipeThrough(new DecompressionStream("gzip"))).text());
 }
 async function upload(uid,key,old){
  if(!/^w[1-3]$/.test(key))throw Error("Android slots are read-only.");
  const stateText=saveSnapshot();
  const blob=new Blob([JSON.stringify({app:"lifesim",v:1,web:1,state:stateText})]);
  const bytes=new Uint8Array(await new Response(blob.stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
  if(bytes.length>6000000)throw Error("This town is too large for cloud upload. Use a file backup.");
  const chunks=[];
  for(let i=0;i<bytes.length;i+=450000){
   let s="";for(let j=i;j<Math.min(i+450000,bytes.length);j+=12000)s+=String.fromCharCode(...bytes.subarray(j,Math.min(j+12000,i+450000)));
   chunks.push(btoa(s));
  }
  const name=docs.slice(docs.indexOf("projects/"))+path(uid,key);
  const writes=chunks.map((s,i)=>({update:{name:name+"c"+i,fields:{d:{stringValue:s}}}}));
  writes.push({currentDocument:old?{updateTime:old.updateTime}:{exists:false},update:{name,fields:{
    updatedAt:{integerValue:String(Date.now())},n:{integerValue:String(chunks.length)},device:{stringValue:"Web"},
    preview:{stringValue:[String(state.name||"Town").slice(0,48),dateText(state.minutes),clockText(state.minutes),state.people.find(p=>p.id===state.mainId)?.name||"No main character",state.people.length+" people",(state.pets||[]).length+" pets",(state.places||[]).length+" places",state.people.some(p=>p.getaway||p.tour||p.run499||p.trip)?"Check travel routes and arrival times":"",state.importCalls?.length?"Check vehicle assignments":"",state.rail?.lines?.length?"Finish existing track edits on web":""].filter(Boolean).join(" · ")}
  }}});
  const result=await api(":commit",uid,{writes});
  return result.writeResults?.at(-1)?.updateTime;
 }
 const autoKey="life-auto500-"+SLOT;
 let active=false,last=0;
 function policy(){
  try{return JSON.parse(localStorage.getItem(autoKey))}catch{return null}
 }
 function remember(uid,key,revision){
  if(!revision)throw Error("Could not confirm backup revision. Automatic backup paused.");
  localStorage.setItem(autoKey,JSON.stringify({uid,key,revision,at:Date.now(),town:state.syncId500}));
 }
 async function autoSave(){
  const config=policy();
  if(active||!config||!state.syncId500||config.town!==state.syncId500||!state.people.length||Date.now()-Math.max(config.at,last)<60000)return;
  active=true;last=Date.now();
  try{
   await ready();
   if(user?.uid!==config.uid)return;
   const {uid,key,revision}=config,meta=await api(path(uid,key),uid);
   if(policy()?.revision!==revision)return;
   if(meta?.updateTime!==revision){
    localStorage.removeItem(autoKey);
    localStorage.setItem(autoKey+"-conflict",JSON.stringify({uid,key}));toast("Cloud copy changed. Automatic backup paused. Review Cloud saves.");return
   }
   const next=await upload(uid,key,meta);
   if(policy()?.revision===revision&&user?.uid===uid)remember(uid,key,next)
  }catch{toast("Cloud backup failed. Check Cloud saves. Local progress is separate.")}
  finally{active=false}
 }
 setInterval(()=>{if(!document.hidden)autoSave()},300000);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)autoSave()});
 function autoControls(container,uid,status,run){
  const config=policy(),on=config?.uid===uid&&config.town===state.syncId500;
  const label=el("small","",on?"Automatic backup · Web "+config.key.slice(1)+" · Last saved "+new Date(config.at).toLocaleString():"Automatic backup off · Choose a web slot below to save every five minutes and try when leaving.");
  container.append(label);
  if(on)btn(container,"Stop automatic backups",()=>{localStorage.removeItem(autoKey);open()});
  return (row,key)=>btn(row,"Auto backup",()=>run(async()=>{
   if(active)throw Error("A backup is running.");
   const meta=await api(path(uid,key),uid);
   if(!container.isConnected||!confirm("Back up local slot "+SLOT+" to web slot "+key.slice(1)+(meta?" and replace its existing web backup":"")+" now and automatically in future?")){status.textContent="Cancelled";return}
   state.syncId500??=crypto.randomUUID();save();
   const next=await upload(uid,key,meta);remember(uid,key,next);open()
  }))
 }
 function open(){
  const b=page("Cloud saves"),status=el("small"),actions=el("div","life-row");accountView=b;
  b.append(el("p","","Import an Android town or back up this web slot. Web backups store a copy of your town in Firebase under your Google account. You stay signed in on this browser. Sign out on shared devices."),actions,status);
  addUndo(b);
  const file=el("input");file.type="file";file.accept=".json,application/json";file.hidden=true;
  file.onchange=async()=>{try{if(file.files[0])preview(JSON.parse(await file.files[0].text()))}catch(e){status.textContent="Couldn’t import. "+e.message}file.value=""};
  btn(actions,"Import backup file",()=>file.click());b.append(file);
  const slots=el("details"),summary=el("summary","","On this browser · playing slot "+SLOT+" · "+state.people.length+" people");
  slots.append(summary);
  for(let n=1;n<=6;n++)if(n===SLOT||localStorage.getItem(slotKey(n))){
   btn(slots,n===SLOT?"Show my main character":"Open saved web slot "+n,async()=>{
    if(n===SLOT){const person=personById(state.mainId)||state.people[0];if(person)Life.focus(person);return}
    try{
     save();await TownSlots.flush();
     if(!localStorage.getItem(slotKey(n)))throw Error("Slot no longer available.");
     localStorage.setItem("lifesim-slot",String(n));resetting=true;location.reload()
    }catch(e){resetting=false;status.textContent=e.message}
   });
  }
  b.append(slots);
  if(!window.lifeFirebase){status.textContent="Google sign-in is awaiting web configuration. You can import an Android or web backup file now.";return}
  async function run(action,notice=status){
   status.textContent="Working…";
   for(const x of b.querySelectorAll("button"))x.disabled=true;
   try{await action()}catch(e){notice.textContent="Couldn’t finish. "+(typeof e.code==="string"?e.code:e.message);notice.scrollIntoView({block:"nearest"});if(notice!==status)status.textContent=user?.email||""}
   finally{for(const x of b.querySelectorAll("button"))x.disabled=false}
  }
  if(!user){
   const sign=btn(actions,"Sign in with Google",()=>run(async()=>{
    const credential=await lib.signInWithPopup(auth,new lib.GoogleAuthProvider());
    user=credential.user;if(b.isConnected&&b.closest("dialog")?.open)open();
   }),true);
   sign.disabled=true;sign.hidden=true;status.textContent="Restoring Google sign-in…";
   ready().then(()=>{
    if(!b.isConnected||!b.closest("dialog")?.open)return;
    if(user){open();return}
    sign.hidden=false;sign.disabled=false;status.textContent="";
   }).catch(()=>{starting=null;status.textContent="Sign-in could not load. Check your internet connection."});
   return;
  }
  const uid=user.uid;
  b.append(el("small","","Currently playing web slot "+SLOT+" · "+state.people.length+" people. Load & play opens a separate copy. Your current town stays saved."));
  btn(actions,"Sign out",()=>run(async()=>{await lib.signOut(auth);localStorage.removeItem(autoKey);localStorage.removeItem(autoKey+"-conflict");user=null;if(b.isConnected)open()}));
  status.textContent=user.email;
  const enableAuto=autoControls(b,uid,status,run);
  let conflict;
  try{conflict=JSON.parse(localStorage.getItem(autoKey+"-conflict"))}catch{}
  if(conflict?.uid===uid){
   b.append(el("p","","Another device changed the backup. Keep both versions by saving this town into an empty cloud slot."));
   btn(b,"Back up as a separate copy",()=>run(async()=>{
    for(const key of ["w1","w2","w3"]){
     if(key===conflict.key||await api(path(uid,key),uid))continue;
     if(!b.isConnected||!confirm("Save a separate copy to empty web slot "+key.slice(1)+"?"))return;
     await upload(uid,key,null);localStorage.removeItem(autoKey+"-conflict");open();return
    }
    status.textContent="All web slots are occupied. Export a file to keep a separate copy."
   }))
  }
  for(const kind of ["s","w"]){
   b.append(el("h3","",kind==="s"?"Android · import only":"Web · manual backups"));
   for(let i=1;i<=3;i++){
    const key=kind+i,row=el("div","life-row");b.append(row);
    const detail=el("small","","Checking…");b.append(detail);
    api(path(uid,key),uid).then(meta=>detail.textContent=meta?"Saved "+new Date(meta.updateTime).toLocaleString()+" · "+(meta.fields.preview?.stringValue||meta.fields.n.integerValue+" parts"):"Empty").catch(()=>detail.textContent="Could not check this slot.");
    const notice=el("strong");notice.setAttribute("role","status");row.after(notice);
    const download=play=>run(async()=>{
     const progress=text=>{notice.textContent=text;notice.scrollIntoView({block:"nearest"})};
     progress("Checking "+(kind==="s"?"Android":"web")+" slot "+i+"…");
     const o=await read(uid,key,progress);
     progress("Loading characters…");
     if(!b.isConnected||!b.closest("dialog")?.open||user?.uid!==uid)return;
     if(!play){preview(o);return}
     const town=convert(o),n=freeSlot();
     progress("Opening "+town.people.length+" people on the map…");
     await playCopy(town,n);
    },notice);
    if(kind==="s")btn(row,"Load & play · "+i,()=>download(true),true);
    btn(row,kind==="s"?"Preview slot "+i:"Import slot "+i,()=>download(false));
    if(kind==="w")enableAuto(row,key);
    if(kind==="w")btn(row,"Back up here",()=>run(async()=>{
     const meta=await api(path(uid,key),uid);
     if(!b.isConnected)return;
     if(meta||i!==SLOT){
      const label=meta?"Replace web cloud slot "+i+" from "+new Date(meta.updateTime).toLocaleString():"Use web cloud slot "+i;
      if(!confirm(label+" with your current local slot "+SLOT+"?")){status.textContent="Cancelled";return}
     }
     const next=await upload(uid,key,meta);
     if(policy()?.uid===uid&&policy()?.key===key&&next)remember(uid,key,next);
     detail.textContent="Saved just now";status.textContent="Web slot "+i+" backed up.";
    }));
   }
  }
 }
 document.getElementById("cloudOpen").onclick=open;
 try{
  if(sessionStorage.getItem("loadedCopy")===String(SLOT)){
   sessionStorage.removeItem("loadedCopy");
   const main=personById(state.mainId)||state.people[0];
   if(main){
    map.resize();
    map.jumpTo({center:[main.lng,main.lat],zoom:14});
    layoutPeople();buildChips();
    if(map.isStyleLoaded())refreshPlaces();
    // A wide first view shows the neighborhood as well as the selected household.
    const hud=document.getElementById("mainHUD");
    if(hud)hud.title="Web slot "+SLOT;
   }
   const loaded=()=>toast("Opened web slot "+SLOT+" · "+state.people.length+" people · "+(state.speed?"Playing":"Paused"));if(map.loaded())loaded();else map.once("load",loaded);
  }
 }catch{}
 if(new URLSearchParams(location.search).get("cloud")==="1"){
  const url=new URL(location.href);url.searchParams.delete("cloud");history.replaceState(null,"",url);
  open();
 }
 return {open,convert,preview};
})();
