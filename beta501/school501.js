// Named pupils use the same pickup clock as SchoolClock501 on Android.
// Paths are transient. Resolve at most one car leg per frame, only during school hours.
window.School501=(()=>{
 const runs=new Map(),students=new Map(),status=new WeakMap();
 let owner,day=-1,next=0,closed=true;
 function clock(fr,total){
  const drive=Math.max(1,total-new Set(fr).size*1.5),arr=[];
  let time=0,prev=0;
  fr.forEach((f,i)=>{
   if(i&&f===prev){arr.push(arr[i-1]);return}
   time+=(f-prev)*drive;arr.push(time);time+=1.5;prev=f
  });
  function at(m){
   if(m<=0)return [0,false];
   let t=0,f=0;
   for(let i=0;i<arr.length;i++){
    if(m<arr[i])return [f+(m-t)/Math.max(.0001,arr[i]-t)*(fr[i]-f),false];
    if(m<arr[i]+1.5)return [fr[i],true];
    t=arr[i]+1.5;f=fr[i]
   }
   return [f+(m-t)/Math.max(.0001,total-t)*(1-f),false]
  }
  function stage(i,h,m,a,end,am,pm){
   const s=arr[i]+.75;
   if(am&&h>=m+s-8&&h<m+s)return "stop";
   if(am&&h>=m+s&&h<m+total)return "out";
   if(am&&h>=m+total&&h<end)return "class";
   if(pm&&h>=end&&h<a)return "wait";
   if(pm&&h>=a&&h<a+s)return "back";
   if(pm&&h>=a+s&&h<end+180)return "home";
   return ""
  }
  return {stage,at,arr}
 }
 const xy=p=>[p.home.lng,p.home.lat],dist=(a,b)=>distM(...a,...b);
 function collect(d){
  const schools=new Map();
  for(const p of state.people){
   if(!p.home||!(p.age>=5&&p.age<=17)||p.schoolBus501===false)continue;
   const list=itemsForDay(p,d);
   const i=list.findIndex(q=>q.k==="VISIT"&&q.s>=470&&placeById(q.b)?.type==="SCHOOL");
   if(i<0)continue;
   const item=list[i],school=placeById(item.b),home=xy(p),after=list[i+1];
   const am=!isAway(list[(i+list.length-1)%list.length].k),pm=!!after&&!isAway(after.k);
   if(!am&&!pm||dist(home,[school.x,school.y])>10000)continue;
   if(!schools.has(school))schools.set(school,[]);
   schools.get(school).push({p,home,am,pm,start:item.s,end:after?.s??1440})
  }
  return schools
 }
 function remove(r){r.art?.m.remove();r.art=null}
 function scan(d){
  const active=new Set();
  for(const [school,kids] of collect(d)){
   kids.sort((a,b)=>a.home[1]-b.home[1]||a.home[0]-b.home[0]||a.p.id-b.p.id);
   for(let i=0;i<kids.length;i+=12){
    const n=i/12+1,group=kids.slice(i,i+12),origin=[school.x,school.y];
    const key=JSON.stringify([school.id,n,origin,group.map(q=>[q.p.id,q.home,q.start,q.end,q.am,q.pm])]);
    active.add(key);if(runs.has(key))continue;
    const pending=group.slice(),stops=[];
    let from=origin;
    while(pending.length){
     pending.sort((a,b)=>dist(from,a.home)-dist(from,b.home));
     const first=pending.shift();from=first.home;
     const pupils=[first];
     for(let j=pending.length-1;j>=0;j--)if(dist(from,pending[j].home)<=42)pupils.push(...pending.splice(j,1));
     stops.push({pt:from,pupils})
    }
    stops.push({pt:origin,pupils:[]});
    runs.set(key,{school,n,group,stops,pts:[origin],index:0,retry:0})
   }
  }
  for(const [key,r] of runs)if(!active.has(key)){remove(r);for(const q of r.group)students.delete(q.p);runs.delete(key)}
 }
 function plan(r,now){
  const a=r.pts.at(-1),stop=r.stops[r.index],b=stop.pt;
  const points=vehRoute(...a,...b,120,true);
  if(!points){r.retry=now+8000;return}
  r.pts.push(...points);stop.last=r.pts.length-1;
  if(++r.index<r.stops.length)return;
  r.cum=polyLen(r.pts);r.length=r.cum.at(-1);
  if(r.length<60){r.failed=true;return}
  const fr=r.stops.slice(0,-1).map(s=>r.cum[s.last]/r.length);
  r.total=r.length/420+1.5*new Set(fr).size;
  r.m=Math.max(240,Math.min(...r.group.map(k=>k.start))-15-r.total);
  r.a=Math.max(...r.group.map(k=>k.end))+5;
  r.clock=clock(fr,r.total);
  r.stops.forEach((s,i)=>s.pupils.forEach(q=>students.set(q.p,{r,i,q})))
 }
 function refresh(){next=0}
 function schedule(p){
  const row=students.get(p);if(!row||closed||p.schoolBus501===false)return "";
  const {r,i,q}=row,offset=r.clock.arr[i]+.75;
  return ["School bus "+r.n,q.am&&"pickup "+clockText(Math.floor(r.m+offset)),q.pm&&"drop-off "+clockText(Math.floor(r.a+offset))].filter(Boolean).join(" · ")
 }
 function tick(now){
  const d=Math.floor(state.minutes/1440),h=state.minutes-d*1440;
  if(state!==owner||d!==day){
   for(const r of runs.values())remove(r);
   runs.clear();students.clear();owner=state;day=d;next=0
  }
  if(now>=next){
   next=now+8000;closed=weekdayOf(state.minutes)>=5||holidayOn(dateOfDay(d))||state.snowDay===d;
   if(!closed)scan(d)
  }
  let budget=h>=180&&h<1320&&!closed;
  for(const r of runs.values()){
   if(!r.clock){
    if(budget&&!r.failed&&now>=r.retry){plan(r,now);budget=false}
    if(!r.clock)continue
   }
   const elapsed=h>=r.a?h-r.a:h-r.m;
   if(closed||elapsed<0||elapsed>=r.total){remove(r);continue}
   const [f,stop]=r.clock.at(elapsed),pos=polyAt(r.pts,r.cum,f*r.length);
   const v=r.art??=svcCarMake("SCHOOL");v.type=4;
   v.im.style.width=v.im.style.height=Math.round(34*SET.vs.bus/100)+"px";
   v.el.title="School bus "+r.n+" · "+r.school.name;
   svcCarUpdate(v,...pos,stop)
  }
 }
 function move(p,dt){
  status.delete(p);
  const data=students.get(p);
  if(!data||closed||p.schoolBus501===false||p.manual||p.hold?.exp>state.minutes||p.outing||p.sickUntil>state.minutes||p.stay||p.trip||p.tour||p.getaway||p.run499||p.homeTask||p.resp)return false;
  const {r,i,q}=data,h=state.minutes%1440;
  const stage=r.clock.stage(i,h,r.m,r.a,q.end,q.am,q.pm);
  if(!stage)return false;
  const riding=stage==="out"||stage==="back",sc=r.school;
  const pos=riding?polyAt(r.pts,r.cum,r.length*r.clock.at(h-(stage==="out"?r.m:r.a))[0]):
   stage==="stop"?r.pts[r.stops[i].last]:stage==="home"?q.home:[sc.x,sc.y];
  const text=riding?"Riding the school bus "+r.n:stage==="stop"?"Waiting for bus "+r.n:stage==="home"?"Home from school":
   (stage==="wait"?"Waiting for the bus at ":h<q.start?"Waiting for class at ":"Studying at ")+sc.name;
  status.set(p,{text,riding});p.lng=pos[0];p.lat=pos[1];p.route=p.to=p.errand=p.doing=null;
  p.asleep=p.toBed=false;p.phase=riding?"travel":stage==="stop"?"stop":stage==="home"?"home":"visit";p.cname=sc.name;
  if(stage==="class"&&h>=q.start)studentTick(p,{type:sc.type,name:sc.name,lng:sc.x,lat:sc.y},dt/120,{k:"VISIT",b:sc.id,s:q.start});
  return true
 }
 return {tick,move,clock,refresh,schedule,clear:p=>status.delete(p),status:p=>status.get(p),reserved:(p,it)=>{const s=students.get(p);return !closed&&s?.q.am&&p.schoolBus501!==false&&s.r.school.id===it.b&&state.minutes%1440<s.r.m+s.r.clock.arr[s.i]+.75}}
})();
