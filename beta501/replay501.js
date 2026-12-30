// Each row is [minute, subject, name, activity, lat, lng, recorded context, household].
const Replay501=(()=>{
 const bytes=new TextEncoder(),size=r=>bytes.encode(JSON.stringify(r)).length+1;
 let sample=-1,total=2,last=new Map(),owner;
 function log(){
  state.shared501=1;
  const data=state.replay501??={enabled:true,rows:[]};
  if(owner!==data){
   owner=data;last.clear();total=2;sample=-1;
   data.rows=data.enabled!==false&&Array.isArray(data.rows)?data.rows.slice(-2500).filter(r=>Array.isArray(r)&&r.length===8&&Number.isInteger(r[0])&&r[0]>=0&&typeof r[1]==="string"&&Number.isFinite(r[4])&&Number.isFinite(r[5])&&Math.abs(r[4])<=90&&Math.abs(r[5])<=180&&size(r)<2048):[];
   for(const r of data.rows){last.set(r[1],r);total+=size(r)}
   trim(data.rows,Math.floor(state.minutes))
  }
  return data
 }
 function trim(rows,t){
  while(rows.length&&(total>255900||rows.length>2500||Math.floor(rows[0][0]/1440)<Math.floor(t/1440)-1)){
   const old=rows.shift();total-=size(old);if(last.get(old[1])===old)last.delete(old[1])
  }
 }
 function record(){
  const t=Math.floor(state.minutes),slot=Math.floor(t/5);
  if(sample===slot&&owner===state.replay501)return;
  const data=log();sample=slot;if(!data.enabled)return;trim(data.rows,t);
  const homes=new Map(),people=new Map(state.people.map(p=>[p.id,p])),walkers=new Map();
  function add(id,name,label,pos,why="",home=""){
   if(!Number.isFinite(pos?.lat)||!Number.isFinite(pos?.lng))return;
   const prev=last.get(id),lat=+pos.lat.toFixed(5),lon=+pos.lng.toFixed(5);
   label=String(label||"").slice(0,90);
   if(prev&&Math.floor(prev[0]/1440)===Math.floor(t/1440)&&prev[3]===label&&prev[6]===String(why||"").slice(0,80)&&prev[7]===home&&(t-prev[0]<30||Math.abs(prev[4]-lat)+Math.abs(prev[5]-lon)<.001))return;
   const row=[t,id,String(name).slice(0,48),label,lat,lon,String(why||"").slice(0,80),home];
   data.rows.push(row);total+=size(row);last.set(id,row)
  }
  for(const p of state.people){
   const home=p.home?Math.trunc(p.home.lat*20000)+","+Math.trunc(p.home.lng*20000):"";
   homes.set(p.id,home);
   const run=p.run499,driver=people.get(p.getaway?.driver501);
   if(run?.pet!=null&&(!run.dogJob||run.index>0&&run.index<run.stops.length))walkers.set(run.pet,p);
   const why=p.getaway?.waiting501?(p.routeWhy||"No connected road available"):
    p.tour?.gt?.delay501>0&&p.tour.gt.fs>state.minutes?"Flight delayed by "+p.tour.gt.delay501+" minutes":
    run?.retry501>Date.now()?"Waiting for a connected road":
    driver&&driver!==p&&driver.getaway?.id===p.getaway.id&&driver.getaway.phase===p.getaway.phase&&p.getaway.phase!=="stay"?"Riding with "+driver.name:
    run?.name?"Activity · "+run.name:p.tour?.dest?"Trip · "+p.tour.dest:
    p.asleep?"Resting at home":p.phase==="work"?(isRemote(p.job)?"Remote shift":"Work or class"):
    p.phase==="commute"?"Travel · "+(p.mode||"commute"):p.phase==="home"?"At home":"";
   add("p"+p.id,p.name,piAct(p),p,why,home)
  }
  for(const pet of state.pets||[]){
   const p=people.get(pet.owner);if(!p)continue;
   const onTrip=p.tour?.animals?.includes(pet.id)||(p.getaway?.pets?.includes(pet.id)&&state.minutes>=(p.getaway.start??0));
   const lead=walkers.get(pet.id)||(onTrip?p:null);
   add("a"+pet.id,pet.name,lead?"With "+lead.name:"At home",lead||p.home,lead?piAct(lead):"",homes.get(p.id))
  }
  if(slot%3===0){

   for(const v of VEH){
    if(v.kind!=="bus"||v.icon!=="bus"||!v.line?.number||!v.line?.pts?.length||!v.cum?.length||!Number.isFinite(v.d))continue;
    const name=String(v.line.name||"Bus").slice(0,48),n=v.line.number;
    const [lng,lat]=polyAt(v.line.pts,v.cum,v.d);
    add("b"+name+"@"+String(v.line.origin??"").slice(0,48)+"/"+n,name+" #"+n,"Bus service",{lat,lng},"Route · "+name)
   }
  }
  trim(data.rows,t)
 }
 function panel(body){
  const today=Math.floor(state.minutes/1440);
  let day=today-1,who="",idx=0,local=true;
  const node=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e};
  function show(){
   const data=log(),events=data.rows.filter(r=>Math.floor(r[0]/1440)===day);
   const main="p"+state.mainId,home=events.filter(r=>r[1]===main).at(-1)?.[7];
   const kin=new Set([main]);
   for(const rel of state.rels||[])if(rel.k!=="FRIEND"&&(rel.a===state.mainId||rel.b===state.mainId))kin.add("p"+(rel.a===state.mainId?rel.b:rel.a));
   const selected=events.filter(r=>!who||r[1]===who||(who==="main"&&r[1]===main)||(who==="kin"&&kin.has(r[1]))||(who==="family"&&home&&r[7]===home));
   body.replaceChildren(node("h3","While You Were Away"));
   function button(parent,label,click,on){
    const b=node("button",label);b.className="ob";b.onclick=()=>{
     const focused=document.activeElement===b;
     click();
     if(focused&&!b.isConnected){
      const next=[...body.querySelectorAll("button")].find(x=>x.textContent===label);
      (next||body.querySelector("button"))?.focus({preventScroll:true})
     }
    };
    if(on!=null){b.setAttribute("aria-pressed",on);if(on)b.style.cssText="background:var(--acc);color:var(--onacc)"}
    parent.append(b)
   }
   for(const d of [today-1,today])button(body,d===today?"Today":"Yesterday",()=>{day=d;idx=0;who="";show()},day===d);
   button(body,data.enabled?"Stop & clear":"Record",()=>{
    if(data.enabled&&!confirm("Stop recording and clear these snapshots?"))return;
    state.replay501={enabled:!data.enabled,rows:[]};idx=0;who="";log();save();show()
   });
   body.append(node("p","Snapshots only · Up to 256 KB · Live time follows your speed setting."));
   const select=node("select");select.setAttribute("aria-label","Follow");select.style.cssText="max-width:100%;min-height:44px;font:inherit";
   for(const [id,name] of [["","Town"],["main","Main"],["kin","Family"],["family","Household"],...new Map(events.map(r=>[r[1],r[2]]))])select.add(new Option(name,id));
   select.value=who;select.onchange=()=>{who=select.value;idx=0;show();body.querySelector('select')?.focus({preventScroll:true})};body.append(select);
   if(!selected.length){body.append(node("p","No recorded moments here yet."));return}
   const canvas=node("canvas"),slider=node("input"),title=node("h4"),reason=node("p"),links=node("div");
   canvas.width=720;canvas.height=310;canvas.style.cssText="display:block;width:100%;margin:12px auto;border-radius:14px";
   canvas.setAttribute("role","img");slider.type="range";slider.min=0;slider.max=selected.length-1;slider.value=idx;slider.style.width="100%";slider.setAttribute("aria-label","Recorded moment");
   const modes=node("div"),legend=node("small");
   button(modes,"Neighborhood",()=>{local=true;show()},local);
   button(modes,"Full trail",()=>{local=false;show()},!local);
   slider.hidden=selected.length<2;body.append(modes,canvas,legend,slider,title,reason,links);
   function draw(){
    const r=selected[idx],past=selected.slice(0,idx+1),trail=past.filter(q=>q[1]===r[1]),ctx=canvas.getContext("2d");
    const cos=Math.max(.2,Math.cos(r[4]*Math.PI/180)),scale=local?.005:Math.max(.005,...trail.map(q=>Math.max(Math.abs(q[4]-r[4]),Math.abs(q[5]-r[5]))));
    const caption=q=>clockText(q[0])+" · "+q[2]+" · "+q[3];
    ctx.fillStyle="#142f40";ctx.fillRect(0,0,720,310);
    const X=x=>360+(x-r[5])*135*cos/scale,Y=y=>155+(r[4]-y)*135/scale;
    let segments=0;
    if(local){
     // Draw the existing road cache only. Keep scrubbing independent of live map state.
     const cx=Math.floor(r[5]*1000),cy=Math.floor(r[4]*1000);
     ctx.beginPath();ctx.strokeStyle="#466276";ctx.lineWidth=4;
     scan:for(let k=0;k<=16;k++)for(let y=-Math.min(k,7);y<=Math.min(k,7);y++)for(let x=-k;x<=k;x++){
      if(Math.max(Math.abs(x),Math.abs(y))!==k)continue;
      for(const id of GRID[(cx+x)+","+(cy+y)]||[]){
       const a=NODES[id];if(!a)continue;
       for(let i=0;i<a.n.length;i++){
        const b=NODES[a.n[i]];if(!b||!(a.m[i]&1))continue;
        ctx.moveTo(X(a.x),Y(a.y));ctx.lineTo(X(b.x),Y(b.y));
        if(++segments>=1600)break scan
       }
      }
     }
     ctx.stroke()
    }
    legend.textContent=local&&!segments?"Recorded positions · No nearby streets loaded":"Recorded positions · North up";
    function dot(q,color,radius){
     ctx.fillStyle=color;ctx.beginPath();ctx.arc(X(q[5]),Y(q[4]),radius,0,Math.PI*2);ctx.fill()
    }
    for(const q of new Map(past.map(q=>[q[1],q])).values())dot(q,"#b4cbd2",5);
    for(const q of trail)dot(q,"#68d9cf",6);
    dot(r,"white",16);dot(r,"#118783",10);
    canvas.setAttribute("aria-label",caption(r)+" · "+trail.length+" recorded positions");title.textContent=caption(r);reason.textContent=r[6]===r[3]?'':r[6];slider.setAttribute("aria-valuetext",title.textContent);
    links.replaceChildren();
    for(let i=Math.max(idx-2,0);i<=Math.min(selected.length-1,idx+4);i++)button(links,caption(selected[i]),()=>{idx=i;slider.value=i;draw()},idx===i)
   }
   slider.oninput=()=>{idx=+slider.value;draw()};draw()
  }
  show()
 }
 return {record,panel}
})();
