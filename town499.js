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
 const look=androidLook;
 town.posts=(a.posts||[]).map(s=>({m:s.t,id:s.a,name:String(s.n),text:String(s.x),likes:num(s.l),look:look(s.look,"A")}));
 town.npcs=[];
 for(const n of a.npcs||[]){
  if(!point(n.lat,n.lng))continue;
  const home=point(n.hlat,n.hlng),work=point(n.wlat,n.wlng);
  const gender=n.gender==="FEMALE"?"F":"M";
  town.npcs.push({name:String(n.name),gender,look:look(n.look,gender),lat:n.lat,lng:n.lng,home,work,homeName:n.hname,workName:n.wname,workBiz:n.wbiz,jobTitle:n.wtitle,
   mode:n.mode==="CAR"?"Car":"Walk",phase:home?"home":"new",shift:n.shift>=0&&n.shift<24?n.shift:9,wait:0,doing:"Settling in"});
 }
 town.set={panel:num(a.district475?.panel),npc:town.npcs.length,rel:a.autoRel!==false,death:!!a.allowDeath};
 town.rentIdx=num(a.rentIndex,1);town.homeIdx=num(a.homeIndex,1);
 town.awards=Object.fromEntries((a.awards||[]).map(k=>[k,true]));town.stats=a.stats||{};
 for(const k of ["taxRate","reserve","taxLast","snowDay"])if(Number.isFinite(a[k]))town[k]=a[k];
 town.people.forEach((p,i)=>{
  const c=a.characters[i],data=c.connected473||{};
  p.atlas490=data.atlas490||{};
  if(c.away>town.minutes&&Number.isFinite(c.away)&&!c.tour){
   p.trip={until:c.away,...p.home,msg:"is back home",home:true};
   p.tripDest=String(c.tripDest||c.awayLabel||"Away")
  }
  p.social=Math.round(num(data.company,.8)*100);p.hygiene=Math.round(num(data.wash,.9)*100);
  p.charge=num(data.charge,100);if(Number.isInteger(data.wallpaper))p.wallpaper=data.wallpaper;
  if(Array.isArray(data.pins499))p.quickPins=data.pins499.slice(0,4);
  p.venueCounts=c.personal472?.visits||{};
  for(const key of ["homeOwned","homeLoan","homePrice","retired","jobless","sickUntil","onCall","goalDone","trainLevel","trainUntil","shift","studying","gpa","major","dorm","partJob","partBiz","partShift"])if(["boolean","number","string"].includes(typeof c[key]))p[key]=c[key];
  for(const [key,src] of Object.entries({protect:"prot",declineDay:"decl",carBody:"body",carPaint:"paint",education:"edu",studyHours:"studyH",gpaCredits:"gpaCr",semStudy:"semH",semDays:"semD",lastStudyH:"lastSH",leaveUntil:"leave",volunteer:"vol",callsRun:"calls",pregUntil:"preg",pregWith:"pregWith"}))if(c[src]!=null)p[key]=c[src];
  if(Number.isInteger(c.birthDay)&&c.birthDay>=0&&c.birthDay<365){p.bm=monthOfDoy(c.birthDay);p.bd=dayOfMonthDoy(c.birthDay)}
  if(CARMODELS.some(v=>v[0]===c.carModel))p.carModel=c.carModel;
  if(SKILLS.some(v=>v[0]===c.hobby))p.hobby=c.hobby;
  if(GOALS.some(v=>v[0]===c.goal))p.goal=c.goal;
  const xp=String(c.xp||"").split(",").map(Number);
  p.xp=Object.fromEntries(SKILLS.map(([key],j)=>[key,num(xp[j])]));
  if(Array.isArray(c.connected473?.bank))p.account={last:p.money,entries:c.connected473.bank.filter(e=>Number.isFinite(e.net)&&Number.isFinite(e.t)).slice(-100).map(e=>({net:e.net,t:e.t,label:String(e.label||"Balance change")}))};
  if(c.homeType)p.homeType=String(c.homeType);
  if(c.unit492)p.unitKey="unit-"+String(c.unit492);
  LifeUI.readFarm(town,p,a.district475?.homes?.[c.unit492||hbKey(p)]);
 });
}

// Android stores paths as alternating latitude and longitude values, while
// MapLibre uses [longitude, latitude] pairs.
function importCivic(o,a,town,decode,point,num){
 function path(arr=[]){
  const pts=[];
  for(let i=1;i<arr.length;i+=2)if(point(arr[i-1],arr[i]))pts.push([arr[i],arr[i-1]]);
  return pts;
 }
 const landmarks=decode(o.landmarks||{}),parks=decode(o.rides||{}),walks=decode(o.paths||{}),signals=decode(o.signals||{});
 town.landmarks=(landmarks.landmarks||[]).filter(q=>point(q.la,q.lo)).map(q=>({id:String(q.id),name:String(q.n),x:q.lo,y:q.la,kind:q.k,visits:num(q.v)}));
 town.pathWays=(walks.w||[]).map((row,i)=>({p:path(row),s:Math.floor(num(walks.k?.[i])/2),d:!(walks.k?.[i]%2)})).filter(w=>w.p.length>=2);
 town.rideGates={en:{},ex:{}};
 for(const [id,g] of Object.entries(parks.gates||{})){
  if(point(g.ela,g.elo))town.rideGates.en[id]=[g.elo,g.ela];
  if(point(g.xla,g.xlo))town.rideGates.ex[id]=[g.xlo,g.xla];
 }
 const color=v=>/^#[0-9A-Fa-f]{6}$/.test(v)?v:"";
 town.rides=(parks.rides||[]).filter(q=>point(q.la,q.lo)).map(q=>rideNorm({
  id:String(q.id),name:String(q.n),kind:q.k,x:q.lo,y:q.la,park:q.p,track:path(q.t),speed:q.s,open:q.op,rides:q.rd,cars:q.nc,wood:q.wd,scale:q.sz,tc:color(q.tc),sc:color(q.sc),tr:color(q.tr)
 }));
 town.sigs={list:(signals.lights||[]).filter(s=>point(s.lat,s.lon)).map(s=>({id:String(s.id),x:s.lon,y:s.lat,m:!!s.m})),removed:signals.removed||[],cells:signals.cells||[]};
 town.set.tl=true;
 town.treasury=num(a.funds,3000);town.tax=num(a.taxRate,10);
 if(a.alloc?.length===6)town.alloc=a.alloc;
 town.hist=(a.history||[]).map(([d,pop,funds,happy,wealth])=>({d,pop,funds,happy,wealth}));
 town.recaps=Object.fromEntries((a.recaps||[]).map(e=>[e.id,Array.isArray(e.t)?e.t:[String(e.t)]]));
 town.govTaxes=a.govTaxes!==false;
 town.govs=Object.fromEntries((a.govs||[]).map(g=>[g.k,{key:g.k,level:g.l,name:g.n,kind:g.kind,code:g.c,leader:g.ld,title:g.t,party:g.p,incomeTax:g.tax,minWage:g.mw,termEndDay:g.end,
   leaderCharId:g.lc>=0?g.lc:null,treasury:num(g.tr),curfew:num(g.cf),police:num(g.po,50),fire:num(g.fi,50),schools:num(g.sc,50),sentencing:num(g.sn,1),playerControl:!!g.pc}]));
 town.runners=[];town.runnerParty={};
 for(const v of a.runners||[]){
  const i=v.lastIndexOf("|");if(i<1)continue;
  town.runners.push(v.slice(0,i));town.runnerParty[v.slice(0,i)]=v.slice(i+1);
 }
 const entries=Object.entries(a.stationStats||{});
 const rigs=(a.rigs||[]).filter(r=>Object.hasOwn(VT,r.t)).map(r=>({id:r.id,type:r.t,st:r.st}));
 town.disp={rigs,calls:[],auto:a.autoDispatch!==false,handled:num(a.handled),missed:num(a.missed),resp:num(a.respTotal),
  hist:a.callLog||[],ledger:a.ledger||[],eq:{FIRE:0,POLICE:0,EMS:0,...a.equip},nid:Math.max(num(a.rigSeq,1),...rigs.map(r=>num(r.id)+1)),
  stlv:a.stationLvl||{},scalls:Object.fromEntries(entries.map(([k,v])=>[k,[v.n,v.m]])),slog:Object.fromEntries(entries.map(([k,v])=>[k,v.log||[]]))};
 town.importCalls=[];
 for(const c of a.incidents||[]){
  if(!point(c.lat,c.lng)||!Object.hasOwn(DK,c.kind)||c.state>=2||DK[c.kind].em===false)continue;
  town.importCalls.push({id:town.disp.nid++,kind:c.kind,x:c.lng,y:c.lat,start:town.minutes,state:0,stage:Math.max(0,Math.min(Math.floor(num(c.stage)),DK[c.kind].st.length-1)),work:Math.max(0,num(c.work)),resp:[],firstArrival:-1,aid:{}})
 }
 const disaster=String(a.disaster||"").toLowerCase();
 if(Object.hasOwn(DISK,disaster)&&num(a.disasterEnd)>town.minutes)town.dis={kind:disaster,until:a.disasterEnd,calls:num(a.disasterCalls),boost:DISK[disaster].boost,day:Math.floor(town.minutes/1440)};
 town.vacs=[];
 for(const v of a.vacations||[]){
  if(num(v.s)<town.minutes||!town.people.some(p=>p.id===v.c)||!Number.isInteger(v.d)||v.d<1)continue;
  const opt=v.choices485||{},target=opt.house491;
  if(target){
   const home=town.retreats?.find(h=>h.androidId===String(target.id)&&h.owner===v.c);
   if(home&&!home.plan&&!opt.air&&!opt.flight&&!num(opt.transport)&&!num(v.cost)){
    const guests=(v.companions||[]).filter(id=>town.people.some(p=>p.id===id));
    home.plan={at:v.s,days:v.d,ids:[...new Set([v.c,...guests])],open:!!opt.open493,today:!!opt.today493,pets:town.pets.filter(q=>(opt.pets494||[]).includes(q.id)&&(q.owner===v.c||guests.includes(q.owner))).map(q=>q.id)}
   }
  }else if(!v.companions?.length&&typeof v.dest==="string"&&v.dest)town.vacs.push({id:num(v.id),charId:v.c,startAbs:v.s,days:v.d,cost:Math.max(0,num(v.cost)),dest:v.dest});
 }
 town.campusCenters=a.collegeCenters||[];
 const known=id=>town.people.some(p=>p.id===id);
 town.weds=(a.weddings||[]).filter(w=>w.s>=town.minutes&&known(w.a)&&known(w.b)).map(w=>({a:w.a,b:w.b,start:w.s}));
 town.online=(a.online||[]).filter(v=>v.s>=town.minutes&&v.i?.every(known)).map((v,i)=>({id:Date.now()+i,ids:v.i,startAbs:v.s,minutes:v.m}));
}
