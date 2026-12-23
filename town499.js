// Translate Android's per-slot files to the web simulation's live data structures.
function importDistrict(o,a,town,decode,point,num){
 const coords=s=>String(s||"").split(";").map(v=>v.split(",").map(Number))
  .filter(([lat,lon])=>point(lat,lon)).map(([lat,lon])=>[lon,lat]);
 const stop=s=>({id:String(s.id),x:s.lon,y:s.lat,name:String(s.name||"Stop")});
 const seen=new Set(town.places.map(z=>z.id));
 const add=(z,type)=>{
  if(!point(z.y,z.x)||seen.has(z.id))return;
  seen.add(z.id);town.places.push({...z,type,kind:kindOfType(type)||"fun"});
 };
 const rail=decode(o.rail||{}),bus=decode(o.bus||{}),air=decode(o.air||{});
 town.rail={lines:[]};town.busLines=[];town.ferry={piers:[],routes:[]};
 for(const l of rail.lines||[]){
  const pts=coords(l.pts);
  if(pts.length<2)continue;
  const stops=[];
  for(const s of l.stops||[]){
   if(!point(s.lat,s.lon))continue;
   let best=Infinity,idx=0;
   pts.forEach(([x,y],i)=>{const d=distM(x,y,s.lon,s.lat);if(d<best){best=d;idx=i}});
   if(!stops.includes(idx))stops.push(idx);
   add(stop(s),"TRAIN_STATION");
  }
  town.rail.lines.push({id:crypto.randomUUID(),name:String(l.name||"Rail"),pts,stops:stops.sort((x,y)=>x-y)});
 }
 const pier=z=>{if(!town.ferry.piers.some(q=>q.id===z.id))town.ferry.piers.push(z)};
 for(const s of bus.piers||[])if(point(s.lat,s.lon))pier(stop(s));
 for(const l of bus.lines||[]){
  const stops=(l.stops||[]).map(stop),segments=(l.segs||[]).map(coords);
  if(stops.length<2||stops.some(z=>!point(z.y,z.x))||segments.length!==stops.length-1||segments.some(s=>s.length<2))continue;
  const pts=[[stops[0].x,stops[0].y]],stopIdx=[0];
  for(const seg of segments){for(const p of seg.slice(1))pts.push(p);stopIdx.push(pts.length-1)}
  const line={id:crypto.randomUUID(),name:String(l.name||"Line"),pts,stopIdx};
  if(l.ferry){
   stops.forEach(pier);town.ferry.routes.push({...line,piers:stops.map(z=>z.id)});
  }else{
   stops.forEach(s=>add(s,"BUS_STOP"));
   town.busLines.push({...line,stops,segs:[null,...segments],color:/^#[a-f0-9]{6}$/i.test(l.color)?l.color:BUSCOLS[0]});
  }
 }
 town.airfields=[];
 for(const f of air.airports||[]){
  if(!point(f.lat,f.lon))continue;
  const paths=arr=>(arr||[]).map(coords).filter(s=>s.length>1);
  const airport={...stop(f),iata:String(f.iata||""),rw:paths(f.rw),tw:paths(f.tw),gt:coords(f.gt)};
  town.airfields.push(airport);add(stop(f),"AIRPORT");
 }
 const hidden=new Set(a.hiddenStops||[]);
 for(const s of a.stops||[])if(!hidden.has(s.id)){const type=({BUS:"BUS_STOP",TRAIN:"TRAIN_STATION",AIRPORT:"AIRPORT"})[s.type];if(type)add(stop({...s,lon:s.lng}),type)}
 const main=town.people.find(p=>p.id===a.district475?.player);
 if(main){town.mainId=main.id;town.cam={lat:main.lat,lng:main.lng,z:16}}
 const bonds=new Map((a.bonds||[]).map(b=>[b.k,b.v]));
 for(const r of town.rels){
  const key=Math.min(r.a,r.b)+"-"+Math.max(r.a,r.b);
  r.bond=Math.max(0,Math.min(100,num(bonds.get(key),r.bond)));
 }
 town.cal=(a.calEvents||[]).filter(e=>Number.isFinite(e.t)&&e.x).map(e=>({id:e.id,start:e.t,title:String(e.x),weekly:!!e.w,pid:e.c>=0?e.c:undefined}));
 town.log=[...(a.log||[]).map(e=>({m:e.t,t:String(e.x)})),...(a.moments||[]).map(e=>({m:e.t,t:String(e.x),album:1}))].sort((a,b)=>a.m-b.m).slice(-400);
 const look=(arr,g)=>{
  const l=randomLook(g);
  if(Array.isArray(arr))"skin hair hairStyle eyes outfit mouth glasses eyeStyle brows nose beard accessory marks top stache".split(" ").forEach((key,i)=>{
   if(key==="glasses")l[key]=!!arr[i];else if(Number.isInteger(arr[i])&&arr[i]>=0&&arr[i]<(Palette[key]?.length||24))l[key]=arr[i];
  });
  return l;
 };
 town.posts=(a.posts||[]).map(s=>({m:s.t,id:s.a,name:String(s.n),text:String(s.x),likes:num(s.l),look:look(s.look,"A")}));
 town.npcs=[];
 for(const n of a.npcs||[]){
  if(!point(n.lat,n.lng))continue;
  const home=point(n.hlat,n.hlng),work=point(n.wlat,n.wlng);
  const gender=n.gender==="FEMALE"?"F":"M";
  town.npcs.push({name:String(n.name),gender,look:look(n.look,gender),lat:n.lat,lng:n.lng,home,work,homeName:n.hname,workName:n.wname,workBiz:n.wbiz,jobTitle:n.wtitle,
   mode:n.mode==="CAR"?"Car":"Walk",phase:home?"home":"new",shift:n.shift>=0&&n.shift<24?n.shift:9,wait:0,doing:"Settling in"});
 }
 town.set={npc:town.npcs.length,rel:a.autoRel!==false,death:!!a.allowDeath};
 town.rentIdx=num(a.rentIndex,1);town.homeIdx=num(a.homeIndex,1);
 town.awards=Object.fromEntries((a.awards||[]).map(k=>[k,true]));town.stats=a.stats||{};
 for(const k of ["taxRate","reserve","taxLast","snowDay"])if(Number.isFinite(a[k]))town[k]=a[k];
 town.people.forEach((p,i)=>{
  const c=a.characters[i];
  for(const key of ["homeOwned","homeLoan","homePrice","retired","jobless","sickUntil","onCall","goalDone","trainLevel","trainUntil","shift","studying","gpa","major","dorm","partJob","partBiz","partShift"])if(["boolean","number","string"].includes(typeof c[key]))p[key]=c[key];
  for(const [key,src] of Object.entries({protect:"prot",declineDay:"decl",carBody:"body",carPaint:"paint",education:"edu",studyHours:"studyH",gpaCredits:"gpaCr",semStudy:"semH",semDays:"semD",lastStudyH:"lastSH",leaveUntil:"leave",volunteer:"vol",callsRun:"calls",pregUntil:"preg",pregWith:"pregWith"}))if(c[src]!=null)p[key]=c[src];
  if(Number.isInteger(c.birthDay)&&c.birthDay>=0&&c.birthDay<365){p.bm=monthOfDoy(c.birthDay);p.bd=dayOfMonthDoy(c.birthDay)}
  if(CARMODELS.some(v=>v[0]===c.carModel))p.carModel=c.carModel;
  if(SKILLS.some(v=>v[0]===c.hobby))p.hobby=c.hobby;
  if(GOALS.some(v=>v[0]===c.goal))p.goal=c.goal;
  const xp=String(c.xp||"").split(",").map(Number);
  p.xp=Object.fromEntries(SKILLS.map(([key],j)=>[key,num(xp[j])]));
  if(c.unit492)p.unitKey="unit-"+String(c.unit492);
 });
}
