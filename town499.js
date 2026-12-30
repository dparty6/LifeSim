// Translate Android's per-slot files to the web simulation's live data structures.
function resumeTour(p,c,town,point,num){
 const t=c.tour,now=town.minutes;
 if(!t||t.done||!point(t.la,t.lo)||!Number.isFinite(t.lv))return;
 const road=[10,11,12].includes(t.st),stage=({0:"toap",1:"fly",2:"ride",3:"stay",4:"ride2",5:"fly2",6:"ride2",7:"fly",8:"fly2",10:"ride",11:"ride2",12:"stay"})[t.st];
 if(!stage||!road&&t.st!==6&&(!point(t.dla,t.dlo)||!point(t.pla,t.plo)))return;
 const pos=point(c.tourPos494?.lat,c.tourPos494?.lon);
 const base={x:t.lo,y:t.la,name:String(t.rn||t.dest||"Vacation")};
 const ap={x:t.dlo,y:t.dla,name:"Airport"},dp=[t.plo,t.pla];
 const back=t.st===6||road,returnTo=back?[p.home.lng,p.home.lat]:dp;
 const start=pos||([12,3,4,11].includes(t.st)?{lat:t.la,lng:t.lo}:t.st===2?{lat:t.pla,lng:t.plo}:t.st===6&&point(t.dla,t.dlo)?{lat:t.dla,lng:t.dlo}:p.home);
 p.lat=start.lat;p.lng=start.lng;
 const origMode=MODES.find(m=>m.toUpperCase()===t.mode)||p.mode;
 const dest=String(t.dest||base.name),end=Math.max(now,t.lv)+trMins([base.x,base.y],returnTo)+Math.max(0,num(t.fm))+180;
 p.tripDest=dest;
 const tour=p.tour={stage,road,airportHome501:t.st===6,full:true,dest,base,ap,dp,t0:now,leaveAbs:t.lv,end,days:Math.max(1,Math.ceil((end-now)/1440)),origMode,origFuel:num(t.fuel,p.fuel),rental:!!t.rent,rk:String(t.rk||"park"),amuse:t.rk==="amuse"};
 tour.flightMin=num(t.fm,0);
 if(!road&&["ride","ride2","stay"].includes(stage))p.mode=stage==="stay"&&!tour.rental?"Walk":"Car";
 if(stage==="stay"&&t.visitStop!=null&&Number.isFinite(t.visitEnd)&&Math.min(t.visitEnd,t.lv)>now){
  const stop=town.places.find(z=>String(z.id)===String(t.visitStop));
  if(stop){
   tour.st={state:2,stop:stop.id,until:Math.min(t.visitEnd,t.lv),photos:0};
   p.lng=stop.x;p.lat=stop.y;p.phase="shop";p.tourAct="Visiting "+stop.name
  }
 }
 if(stage==="ride"||stage==="ride2"){
  const from=[p.lng,p.lat],to=stage==="ride"?[base.x,base.y]:returnTo;
  tour.leg={a:from,b:to,s:now,e:now+trMins(from,to,p),w:now,rt:0,pts:null,sf:0}
 }else if(stage==="fly"||stage==="fly2"){
  const to=stage==="fly"?dp:[ap.x,ap.y];
  tour.landAt=Math.max(now+1,([7,8].includes(t.st)?now:num(t.fs,now))+Math.max(1,num(t.fm,30)));
  p.trip={tour:1,until:tour.landAt,lng:to[0],lat:to[1],msg:"",home:false}
 }else if(stage==="toap"){p.errand={x:ap.x,y:ap.y,kind:"air",name:ap.name}}
}
function importTownRecords(o,town,decode,point,num){
 const authored=decode(o.myspots||[]),nearby=decode(o.spots||{});
 town.mySpots=[];
 for(const [kind,name,lat,lng] of authored)if(point(lat,lng))town.mySpots.push({kind:String(kind).toLowerCase(),name:String(name),x:lng,y:lat});
 town.spots={};
 for(const [key,types] of Object.entries(nearby)){
  if(!/^-?\d+,-?\d+$/.test(key))continue;
  const spots=town.spots[key]={};
  for(const [type,rows] of Object.entries(types)){
   const kind=type.toLowerCase();
   if(["beach","mountain","lake"].includes(kind)&&Array.isArray(rows))
    spots[kind]=rows.filter(v=>Array.isArray(v)&&point(v[1],v[2])).map(([name,lat,lng])=>[String(name),lng,lat])
  }
 }
 const towns=decode(o.town||{}),hosp=decode(o.hosp||{});
 town.neighborhoods=(towns.towns||[]).map(t=>({key:t.key,kind:t.kind,guests:t.evG||[],venue:t.evV,name:String(t.name||"Town"),county:String(t.county||""),rep:num(t.rep),res:t.res||[],news:(t.news||[]).filter(Array.isArray).map(([time,text])=>({time:num(time),text:String(text)})),event:String(t.evT||""),start:num(t.evS),done:t.evD!==false}));
 town.discharges501=Array.isArray(hosp.d)?hosp.d.slice(-30).map(String):[];
 const admissions=new Map();
 for(const pt of [...(hosp.past501||[]),...(hosp.p||[])]){
  if(!Number.isFinite(pt?.a)||!Number.isFinite(pt.r)||pt.r<pt.a)continue;
  const id=String(pt.id||JSON.stringify([pt.n,pt.h,pt.a,pt.r]));
  if(!admissions.has(id))admissions.set(id,{id,name:String(pt.n),why:String(pt.w),hospital:String(pt.h),crew:String(pt.c||""),start:pt.a,end:pt.r});
 }
 town.patients=[...admissions.values()].sort((a,b)=>a.start-b.start);
}
function restoreCrew(c,record,town,point,num,assigned){
 for(const r of record.crew||[]){
  const p=town.people.find(p=>p.id===r.id)||(r.id<=-1000000&&town.npcs?.find(n=>n.nid===-1000000-r.id));
  if(!p||p.getaway||assigned.has(r.id)||!Object.hasOwn(EMERG,r.service)||![1,2,3].includes(r.stage)||p.tour||p.trip)continue;
  const from=point(r.from?.[0],r.from?.[1])||p.home;
  const pos=point(r.cur?.[0],r.cur?.[1])||from;
  const rig=town.disp.rigs.find(q=>q.id===r.rig);
  const response={pid:r.id,svc:r.service,stage:r.stage,disp:num(r.time,town.minutes),rigId:rig?.id??-1,vt:rig?.type||null,aid:!!r.aid,sx:from.lng,sy:from.lat,leg:0,d:0,tries:0,pts:null,cum:null,tot:0,cx:pos.lng,cy:pos.lat};
  if(r.stage===3&&r.hospital&&r.phase<3){
   response.transfer={hospital:String(r.hospital),until:r.phase===2?num(r.until):null}
  }
  // Android appends the scene after the drivable polyline.
  if(!response.transfer&&r.road!==false&&Array.isArray(r.route)&&r.route.length>=2&&r.route.every(v=>point(v?.[0],v?.[1]))){
   response.pts=r.route.slice(0,r.route.length>=3?-1:undefined).map(([y,x])=>[x,y]);
   response.cum=polyLen(response.pts);response.tot=response.cum.at(-1);
   const progress=Math.min(response.tot,Math.max(0,num(r.progress)));
   if(r.stage===3){
    response.leg=r.leg===1?2:r.leg===2?3:0;
    response.d=response.leg===3?0:response.tot-progress
   }else{
    response.leg=r.stage===2||r.leg===1?1:0;
    response.d=response.leg?response.tot:progress
   }
  }
  if(r.stage===2)c.firstArrival=num(record.first,town.minutes);
  assigned.add(r.id);c.resp.push(response);c.state=1;p.lng=pos.lng;p.lat=pos.lat
 }
}


function restoreStays(a,town,point){
 const groups=new Map();
 for(const [i,c] of a.characters.entries()){
  const data=c.connected473||{},leader=data.vacationLeader??c.id;
  if(!groups.has(leader))groups.set(leader,[]);
  groups.get(leader).push([town.people[i],c])
 }
 for(const [id,group] of groups){
  const host=group.find(([p])=>p.id===id)?.[1],plan=host?.connected473?.trip485;
  const leader=group.find(([p])=>p.id===id)?.[0],main=leader?.tour;
  if(!plan?.house491){
   if(!main||(!plan&&group.length===1))continue;
   const members=[[leader,host],...group.filter(([q,c])=>q!==leader&&q.home&&(q.tour||c.away>town.minutes))];
   const party=members.map(([p])=>p.id);
   const animals=town.pets.filter(q=>party.includes(q.owner)&&plan?.pets494?.includes(q.id)).map(q=>q.id);
   const itinerary=Object.fromEntries(Object.entries(plan||{}).filter(([k,z])=>/^(Visit|Eat)\d+$/.test(k)&&typeof z==="string"&&!plan["done"+k]));
   for(const [q,c] of members){
    if(!q.tour){
     const pos=point(c.tourPos494?.lat,c.tourPos494?.lon)||leader;
     q.lat=pos.lat;q.lng=pos.lng;q.tripDest=leader.tripDest;
     q.tour={...structuredClone(main),origMode:q.mode,origFuel:q.fuel};
     if(main.stage==="stay"&&main.st?.state===2&&!c.tour?.st){q.lat=leader.lat;q.lng=leader.lng;q.phase=leader.phase;q.tourAct=leader.tourAct}
     if(!main.road&&main.stage==="stay")q.mode=leader.mode;
     q.trip=leader.trip?structuredClone(leader.trip):null;
     q.errand=leader.errand?structuredClone(leader.errand):null;
     if(main.stage==="stay"&&distM(q.lng,q.lat,main.base.x,main.base.y)>100&&c.tour?.st===494)q.tour.stage="ride";
     if(["ride","ride2"].includes(q.tour.stage)){
      const from=[q.lng,q.lat],to=q.tour.stage==="ride"?[main.base.x,main.base.y]:main.road||main.airportHome501?[q.home.lng,q.home.lat]:main.dp;
      q.tour.leg={a:from,b:to,s:town.minutes,e:town.minutes+trMins(from,to,q),w:town.minutes}
     }
    }
    if(main.road&&leader.home&&q.home&&q!==leader&&!c.connected473?.drive494&&mDist(q.home,leader.home)<35&&mDist(q,leader)<35)
     q.tour.driver501=leader.id;
    Object.assign(q.tour,{groupId:"import-"+id+"-"+main.end,party,animals,itinerary:{...itinerary},rest:!!plan?.rest495&&q.tour.stage==="ride",t0:Number.isFinite(plan?.start)?plan.start:main.t0})
   }
   continue
  }
  if(!(host.away>town.minutes||plan.open493||main))continue;
  const v=town.retreats?.find(h=>h.androidId===String(plan.house491.id));
  if(!v)continue;
  const native=host.tour;
  const air=native&&native.fm>0&&point(native.dla,native.dlo)&&point(native.pla,native.plo)?
   {from:[native.dlo,native.dla],to:[native.plo,native.pla],minutes:native.fm,label:native.dest||v.name,ticket:Math.max(0,Number(plan.transport)||0)/Math.max(1,group.length)}:
   plan.transport>0?LifeUI.ownerFlight(leader.home,v,town.places):null;
  if(plan.transport>0&&!air)continue;
  const party=[id,...group.filter(([p,c])=>p.id!==id&&(c.away>town.minutes||plan.open493)).map(([p])=>p.id)];
  const pets=town.pets.filter(q=>party.includes(q.owner)&&plan.pets494?.includes(q.id)).map(q=>q.id);
  for(const [p,c] of group){
   if(!party.includes(p.id))continue;
   const pos=point(c.tourPos494?.lat,c.tourPos494?.lon);
   if(pos)Object.assign(p,pos);
   const arrived=distM(p.lng,p.lat,v.lng,v.lat)<45;
   const stage=p.tour?.stage||main?.stage;
   const phase=c.tour?.st===494?"out":c.tour?.st===496||["fly2","ride2"].includes(stage)||c.tour?.st===11?"back":arrived||stage==="stay"?"stay":"out";
   const shared=p!==leader&&!air&&!c.connected473?.drive494&&p.home&&leader.home&&mDist(p.home,leader.home)<35&&mDist(p,leader)<35;
   const flying=air&&["fly","fly2"].includes(stage)?{start:Math.min(town.minutes,(p.tour?.landAt||main?.landAt||town.minutes+air.minutes)-air.minutes)}:null;
   delete p.tour;delete p.trip;delete p.errand;
   p.getaway={id:v.id,name:v.name,air,flying,driver501:shared?leader.id:null,landed:air&&native?.st===6?"back":air&&["ride","stay","wait"].includes(stage)?"out":null,phase,until:main?.leaveAbs??host.away,open:!!plan.open493,today:!!plan.today493,days:Math.max(1,Math.ceil((host.away-town.minutes)/1440)),party,pets,imported:true}
  }
 }
}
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
 const network=decode(o.network498||{}),counts=decode(o.counts||{}),colors=decode(o.colors||{});
 function service(kind,line){
  const cfg=network[kind+"/"+line.name],color=colors[line.name],fleet=counts[line.name];
  if(cfg&&typeof cfg==="object"&&!Array.isArray(cfg))line.service501=cfg;
  if(Number.isInteger(fleet)&&fleet>0)line.fleet501=Math.min(40,fleet);
  if(Number.isInteger(color))line.color="#"+(color&0xffffff).toString(16).padStart(6,"0");
  return line
 }
 town.rail={level:Math.max(0,Math.min(3,num(rail.level))),lines:[]};town.busLines=[];town.ferry={piers:[],routes:[]};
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
  town.rail.lines.push(service("rail",{id:l.id501??crypto.randomUUID(),name:String(l.name||"Rail"),pts,stops:stops.sort((x,y)=>x-y)}));
 }
 const pier=z=>{if(!town.ferry.piers.some(q=>q.id===z.id))town.ferry.piers.push(z)};
 for(const s of bus.piers||[])if(point(s.lat,s.lon))pier(stop(s));
 for(const l of bus.lines||[]){
  const stops=(l.stops||[]).map(stop),segments=(l.segs||[]).map(coords);
  if(stops.length<2||stops.some(z=>!point(z.y,z.x))||segments.length!==stops.length-1||segments.some(s=>s.length<2))continue;
  const pts=[[stops[0].x,stops[0].y]],stopIdx=[0];
  for(const seg of segments){for(const p of seg.slice(1))pts.push(p);stopIdx.push(pts.length-1)}
  const line={id:l.id501??crypto.randomUUID(),name:String(l.name||"Line"),pts,stopIdx};
  if(l.ferry){
   stops.forEach(pier);town.ferry.routes.push(service("water",{...line,piers:stops.map(z=>z.id)}));
  }else{
   stops.forEach(s=>add(s,"BUS_STOP"));
   town.busLines.push(service("bus",{...line,stops,segs:[null,...segments],color:/^#[a-f0-9]{6}$/i.test(l.color)?l.color:BUSCOLS[0]}));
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
  town.npcs.push({nid:Number.isSafeInteger(n.id)&&n.id>=0?n.id:undefined,name:String(n.name),gender,look:look(n.look,gender),lat:n.lat,lng:n.lng,home,work,homeName:n.hname,workName:n.wname,workBiz:n.wbiz,jobTitle:n.wtitle,
   mode:n.mode==="CAR"?"Car":"Walk",phase:home?"home":"new",shift:n.shift>=0&&n.shift<24?n.shift:9,wait:0,doing:"Settling in"});
 }
 town.set={panel:num(a.district475?.panel),npc:town.npcs.length,rel:a.autoRel!==false,death:!!a.allowDeath};
 town.rentIdx=num(a.rentIndex,1);town.homeIdx=num(a.homeIndex,1);
 town.awards=Object.fromEntries((a.awards||[]).map(k=>[k,true]));town.stats=a.stats||{};
 for(const k of ["taxRate","reserve","taxLast","snowDay"])if(Number.isFinite(a[k]))town[k]=a[k];
 town.people.forEach((p,i)=>{
  const c=a.characters[i],data=c.connected473||{};
  p.atlas490=data.atlas490||{};
  if(Number.isInteger(data.town487?.sitter))p.sitter491=data.town487.sitter;
  resumeTour(p,c,town,point,num);
  if(c.away>town.minutes&&Number.isFinite(c.away)&&!c.tour){
   p.trip={until:c.away,...p.home,msg:"is back home",home:true};
   p.tripDest=String(c.tripDest||c.awayLabel||"Away")
  }
  p.origin501=String(data.origin501??c.id);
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
 town.parties=[];
 const members501=new Map(town.people.map(q=>[q.id,q]));
 const eaten501=new Map(a.characters.map(q=>[q.id,q.connected473?.out489?.ate]));
 for(const event of a.parties||[]){
  const start=event.start,dur=num(event.min,120);
  if(event.act!=="cookout"||!Number.isFinite(start)||dur<=0||start+dur<=town.minutes)continue;
  const guests=[...new Set(event.guests||[])].filter(id=>members501.has(id));
  if(!guests.includes(event.host))continue;
  const id="cookout-"+event.host+"-"+start;
  town.parties.push({id,hostId:event.host,startAbs:start,minutes:dur,guests,activity:"cookout",title:"Backyard cookout",prev:{},fed:guests.filter(k=>eaten501.get(k)===start)});
  for(const k of guests){
   const person=members501.get(k);
   if(!person.hg||person.hg.s>start)person.hg={s:start,e:start+dur,text:"Backyard cookout",home:1,pid:id}
  }
 }
 restoreStays(a,town,point);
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
 importTownRecords(o,town,decode,point,num);
 town.importCalls=[];const assigned=new Set(),callIds=new Set();
 for(const c of a.incidents||[]){
  if(!point(c.lat,c.lng)||!Object.hasOwn(DK,c.kind)||c.state>=2&&!c.crew?.some(r=>r.stage===3)||DK[c.kind].em===false)continue;
  const id=Number.isSafeInteger(c.id)&&c.id>0&&c.id<=100000000&&!callIds.has(c.id)?c.id:town.disp.nid++;
  callIds.add(id);town.disp.nid=Math.max(town.disp.nid,id+1);
  town.importCalls.push({id,origin501:String(c.origin501??c.id??id),kind:c.kind,x:c.lng,y:c.lat,start:num(c.t,town.minutes),state:0,stage:Math.max(0,Math.min(Math.floor(num(c.stage)),DK[c.kind].st.length-1)),work:Math.max(0,num(c.work)),resp:[],firstArrival:-1,aid:{}});
  restoreCrew(town.importCalls.at(-1),c,town,point,num,assigned);
  if(c.state>=2)Object.assign(town.importCalls.at(-1),{state:2,endAt:town.minutes})
 }
 const disaster=String(a.disaster||"").toLowerCase();
 if(Object.hasOwn(DISK,disaster)&&num(a.disasterEnd)>town.minutes)town.dis={kind:disaster,until:a.disasterEnd,calls:num(a.disasterCalls),boost:DISK[disaster].boost,day:Math.floor(town.minutes/1440)};
 town.vacs=[];
 for(const v of a.vacations||[]){
  if(num(v.s)<town.minutes||!town.people.some(p=>p.id===v.c)||!Number.isInteger(v.d)||v.d<1)continue;
  const opt=v.choices485||{},target=opt.house491;
  if(target){
   const home=town.retreats?.find(h=>h.androidId===String(target.id)&&h.owner===v.c);
   const cost=Math.max(0,num(opt.transport)||num(v.cost)),air=home&&(cost||opt.air||opt.flight)?LifeUI.ownerFlight(town.people.find(p=>p.id===v.c)?.home,home,town.places):null;
   if(home&&!home.plan&&(air||!opt.air&&!opt.flight&&!cost)){
    const guests=(v.companions||[]).filter(id=>town.people.some(p=>p.id===id));
    home.plan={air,cost,rest:!air&&!!opt.rest495,packing:opt.list495||{},at:v.s,days:v.d,ids:[...new Set([v.c,...guests])],open:!!opt.open493,today:!!opt.today493,pets:town.pets.filter(q=>(opt.pets494||[]).includes(q.id)&&(q.owner===v.c||guests.includes(q.owner))).map(q=>q.id)}
   }
  }else if(typeof v.dest==="string"&&v.dest){
   const booking={id:num(v.id),charId:v.c,startAbs:v.s,days:v.d,cost:Math.max(0,num(v.cost)),dest:v.dest};
   const companions=[...new Set((v.companions||[]).filter(id=>id!==v.c&&town.people.some(p=>p.id===id)))];
   const flight=flightOf(plainDest(v.dest)),host=town.people.find(p=>p.id===v.c);
   const coord=point(opt.lat,opt.lon);
   const ap=flight&&town.places.filter(z=>z.type==="AIRPORT").sort((a,b)=>distM(a.x,a.y,host.lng,host.lat)-distM(b.x,b.y,host.lng,host.lat))[0];
   if(coord||flight&&ap){
    booking.packing=opt.list495||{};booking.rest=!!opt.rest495;
    booking.itinerary=Object.fromEntries(Object.entries(opt).filter(([k,z])=>/^(Visit|Eat)\d+$/.test(k)&&typeof z==="string"&&!opt["done"+k]));
    booking.companions=companions;booking.payer=opt.payer??v.c;booking.pets=opt.pets494||[];
    booking.flight=!!flight;booking.rent=hasRental(v.dest);booking.dest=plainDest(v.dest);
    if(ap)booking.ap={x:ap.x,y:ap.y,name:ap.name};
    const lodging=opt.hotel&&town.places.find(h=>h.id===opt.hotel&&h.type==="HOTEL");
    booking.place=lodging?{name:lodging.name,id:lodging.id,x:lodging.x,y:lodging.y,hotel:true}:{x:coord?.lng??flight.lng,y:coord?.lat??flight.lat,name:String(opt.spot||flight?.name||v.dest)}
   }else if(companions.length)continue;
   town.vacs.push(booking)
  }
 }
 town.campusCenters=a.collegeCenters||[];
 const known=id=>town.people.some(p=>p.id===id);
 town.weds=(a.weddings||[]).filter(w=>w.s>=town.minutes&&known(w.a)&&known(w.b)).map(w=>({a:w.a,b:w.b,start:w.s}));
 town.online=(a.online||[]).filter(v=>v.s>=town.minutes&&v.i?.every(known)).map((v,i)=>({id:Date.now()+i,ids:v.i,startAbs:v.s,minutes:v.m}));
}
