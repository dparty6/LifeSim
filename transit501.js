// Timetable uses game minutes and distances in meters, like Android ServiceClock501.
const Transit501=(()=>{
 function clock(dist,length,kind,options={},fixed=0,level=0){
  const [speed,defaultDwell,layover,target]=kind==="bus"?[6,.5,1.5,10]:kind==="ferry"?[8,2,4,20]:[12,1,2,[15,11,8,5][level]||15];
  const dwell=kind==="bus"&&Number.isFinite(options.dwell)?Math.min(3,Math.max(.1,options.dwell)):defaultDwell;
  const direction=[-1,1].includes(options.direction)?options.direction:0;
  const reverse=dist.map((_,i)=>length-dist[dist.length-1-i]);
  const times=ds=>ds.map((d,i)=>d/(speed*60)+i*dwell);
  const a=times(dist),b=times(reverse),tf=a.at(-1),half=tf+layover,cycle=direction?half:half*2;
  const count=kind==="train"&&options.track==="Single"?1:kind==="train"&&options.track==="Siding"?2:
    Number.isInteger(fixed)&&fixed>0?Math.min(fixed,40):Math.min(14,Math.max(2,Math.round(half*2/target)));
  const headway=cycle/count;
  function along(t,ds,arr){
   if(t<=0)return ds[0];
   let lo=0,hi=arr.length;
   while(lo<hi){const m=(lo+hi)>>1;if(arr[m]<=t)lo=m+1;else hi=m}
   if(lo===0)return ds[0];
   if(lo===arr.length||t<=arr[lo-1]+dwell)return ds[lo-1];
   const start=arr[lo-1]+dwell,x=Math.min(1,(t-start)/Math.max(.00001,arr[lo]-start));
   return ds[lo-1]+(ds[lo]-ds[lo-1])*(x*x*(3-2*x)*.55+.45*x)
  }
  function at(k,time){
   const t=((time-k*headway)%cycle+cycle)%cycle;
   if(direction<0)return [length-along(t,reverse,b),-1];
   if(t<=tf)return [along(t,dist,a),1];
   if(t<=half)return [length,1];
   if(t<=half+tf)return [length-along(t-half,reverse,b),-1];
   return [0,-1]
  }
  function active(time){
   const h=((time/60)%24+24)%24;
   switch(options[weekdayOf(time)>=5?"weekend":"weekday"]){
    case "Day":return h>=6&&h<22;
    case "Peak":return h>=6&&h<10||h>=15&&h<19;
    case "Night":return h>=21||h<6;
    case "Custom":{const s=options.start??5,e=options.end??23;return s<e?h>=s&&h<e:h>=s||h<e}
    case "Off":return false;
    default:return true
   }
  }
  function next(i,fwd,time){
   if(direction&&(direction>0)!==fwd)return Infinity;
   const base=(fwd?a[i]:(direction<0?0:half)+b[b.length-1-i])+dwell;
   let d=base+Math.ceil((time-base)/headway)*headway;
   if(d<time)d+=headway;
   for(let n=0;n<=192;n++){
    if(active(d))return d;
    d+=Math.max(1,Math.ceil(((Math.floor(d/60)+1)*60-d)/headway))*headway
   }
   return Infinity
  }
  function ride(i,j){return j>i?a[j]-(a[i]+dwell):b[b.length-1-j]-(b[b.length-1-i]+dwell)}
  return {at,active,next,ride,count,headway,direction}
 }
 function build(l,kind,idx){
  const stops=kind==="train"?l.stops:l.stopIdx;
  if(!stops||stops.length<2||l.pts.length<2)return;
  const cum=polyLen(l.pts),len=cum.at(-1);
  if(!(len>0)||stops.some((s,i)=>!Number.isInteger(s)||cum[s]==null||i&&s<=stops[i-1]))return;
  const opts={...l.service501};
  if(kind==="bus"&&Object.keys(opts).length&&distM(...l.pts[0],...l.pts.at(-1))<25)opts.direction=1;
  const sched=clock(stops.map(s=>cum[s]),len,kind,opts,l.fleet501,state.rail?.level);
  const name=l.name||"Line "+(idx+1);
  for(let k=0;k<sched.count;k++){
   const v=vehMake(kind==="train"?"train":"bus",kind,kind==="train"?36:kind==="bus"?34:38);
   v.col=l.color||(kind==="train"?TPAL[idx%TPAL.length]:null);
   v.line={pts:l.pts,stops,name,origin:kind==="bus"?l.stops[0]?.id:null,number:k+1};
   Object.assign(v,{sched,source501:l,cum,d:0,dir:1,wait:0,unit501:k});VEH.push(v)
  }
 }
 // Search actual platform times, including a change to a second line.
 function journey(kind,from,to,now,services=VEH){
  if(from==null||to==null||from===to)return null;
  const routes=services.filter(v=>v.sched&&v.unit501===0&&v.icon===kind).map(v=>{
   const l=v.source501;
   const ids=v.line.stops.map((j,i)=>kind==="bus"?l.stops[i]?.id:
    state.places.find(p=>p.type==="TRAIN_STATION"&&distM(p.x,p.y,...l.pts[j])<35)?.id);
   return {v,ids}
  });
  const frontier=new Map([[from,{at:now,legs:[]}]]);
  let best=null;
  for(let pass=0;pass<2;pass++){
   const prior=new Map(frontier);
   for(const {v,ids} of routes)ids.forEach((id,i)=>{
    const entry=prior.get(id);
    if(!entry||entry.legs.length!==pass)return;
    for(let dir of [-1,1]){
     const dep=v.sched.next(i,dir>0,entry.at);
     if(!Number.isFinite(dep))continue;
     for(let j=i+dir;j>=0&&j<ids.length;j+=dir){
      const end=ids[j],at=dep+v.sched.ride(i,j);
      if(end==null||!Number.isFinite(at)||at<=dep||at>=(frontier.get(end)?.at??Infinity))continue;
      const item={at,legs:[...entry.legs,{v,i,j,dep,at}]};
      frontier.set(end,item);if(end===to)best=item
     }
    }
   })
  }
  if(!best)return null;
  return best.legs.map(({v,i,j,dep,at})=>{
   const a=v.line.stops[i],b=v.line.stops[j],pts=v.line.pts.slice(Math.min(a,b),Math.max(a,b)+1);
   if(a>b)pts.reverse();
   const stages=[];
   for(let k=i,dir=Math.sign(j-i);k!==j;k+=dir){
    const start=k===i?0:v.sched.ride(i,k);
    const end=v.sched.ride(i,k+dir);
    const run=v.sched.ride(k,k+dir);
    const meters=s=>Math.abs(v.cum[v.line.stops[s]]-v.cum[a]);
    stages.push({start:Math.max(start,end-run),end,a:meters(k),b:meters(k+dir)})
   }
   return {name:v.line.name,dep,at,pts,cum:polyLen(pts),stages}
  })
 }
 function advance(p,dt){
  const t=p.trip,r=t.service501,now=state.minutes;
  p.phase="TRAVEL";
  if(!r.legs){
   if(distM(p.lng,p.lat,r.x,r.y)>3){
    const mode=p.mode;p.mode="Walk";
    try{if(!walkTo(p,dt,r.x,r.y,"station501"+r.from)){r.status=routeWait501.get(p)===now?"Waiting for a road to the stop":"Walking to "+r.stop;return true}}
    finally{p.mode=mode}
   }
   // The actual arrival can be later than the estimate shown at booking.
   const legs=journey(r.kind,r.from,r.to,now);
   if(!legs||p.money<r.fare){p.trip=null;p.route=null;toast(!legs?"No connecting service":"Cannot afford the fare");return true}
   p.money-=r.fare;r.legs=legs;t.until=legs.at(-1).at;p.route=null
  }
  if(now>=t.until)return false;
  const leg=r.legs.find(l=>l.at>now);
  if(!leg)return false;
  r.status=now<leg.dep?(leg===r.legs[0]?"Waiting for ":"Changing to ")+leg.name+" · "+clockText(leg.dep):"Riding "+leg.name;
  const elapsed=now-leg.dep,seg=leg.stages.find(s=>s.end>=elapsed)||leg.stages.at(-1);
  const f=Math.max(0,Math.min(1,(elapsed-seg.start)/Math.max(.00001,seg.end-seg.start)));
  const d=seg.a+(seg.b-seg.a)*(f*f*(3-2*f)*.55+.45*f);
  [p.lng,p.lat]=polyAt(leg.pts,leg.cum,d);
  return true
 }
 function board(){
  const routes=VEH.filter(v=>v.sched&&v.unit501===0),now=state.minutes;
  const body=Life.page("Departures",()=>{Life.close();renderSettings()});
  const services=routes.map(v=>{
   const l=v.source501;
   const names=v.line.stops.map((j,i)=>{
    if(v.icon==="bus")return l.stops[i];
    if(v.icon==="ferry")return state.ferry.piers.find(p=>p.id===l.piers[i]);
    const pt=l.pts[j];return state.places.find(p=>p.type==="TRAIN_STATION"&&distM(p.x,p.y,...pt)<35)
   });
   return {v,names}
  });
  if(!services.length)body.append(Life.el("p","","Build a line with at least two stops first."));
  const time=t=>Number.isFinite(t)?clockText(t)+(Math.floor(t/1440)>Math.floor(now/1440)?" · Day "+(1+Math.floor(t/1440)):""):"No service";
  for(const {v,names} of services){
   const box=Life.el("details","life-entry"),s=v.sched;
   body.append(box);box.append(Life.el("summary","",v.line.name+" · "+s.count+" vehicles"));
   box.ontoggle=()=>{
    if(!box.open||box.children.length>1)return;
    for(const forward of [true,false]){
     if(s.direction&&forward!==(s.direction>0))continue;
     const seq=names.map((_,i)=>i);if(!forward)seq.reverse();
     box.append(Life.el("strong","","Toward "+(names[seq.at(-1)]?.name||"Stop "+(seq.at(-1)+1))));
     for(const i of seq.slice(0,-1)){
      const stop=names[i];
      const lines=services.filter(q=>q.v.icon===v.icon&&q.names.some(n=>n&&n.id===stop?.id)).map(q=>q.v.line.name).sort();
      const platform=1+2*Math.max(0,lines.indexOf(v.line.name))+(forward?0:1);
      const dep=s.next(i,forward,now);
      box.append(Life.el("p","",(stop?.name||"Stop "+(i+1))+" · Platform "+platform+" · "+time(dep)));
      if(!Number.isFinite(dep))continue;
      const nextStop=i+(forward?1:-1),destination=names[nextStop];
      if(!destination)continue;
      const arrive=dep+s.ride(i,nextStop);
      for(const q of services){
       if(q.v===v)continue;
       const j=q.names.findIndex(st=>st&&st.id===destination.id);
       if(j<0)continue;
       const departures=[];
       if(j<q.names.length-1)departures.push(q.v.sched.next(j,true,arrive));
       if(j>0)departures.push(q.v.sched.next(j,false,arrive));
       const connection=Math.min(...departures);
       if(Number.isFinite(connection))box.append(Life.el("small","","At "+destination.name+" · "+q.v.line.name+" "+time(connection)+" · "+Math.ceil(connection-arrive)+" min wait"))
      }
     }
    }
   }
  }
  Life.btn(body,"Refresh times",board)
 }
 return {clock,build,board,journey,advance}
})();
