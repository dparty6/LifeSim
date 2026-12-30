// Sample only visible features after the map settles. No additional tile requests.
const Nature501=(()=>{
 const names=["Deer","Geese","Fireflies","Tides","Migration","Crosswalks"];
 let crossing=null;
 let dirtyAt=0,scanKey="",sites={},lastMap=null;
 function visible(zoom,night,hour,season,weather){
  return [zoom>=15&&(night||hour>=5&&hour<=9||hour>=17),zoom>=14&&!night&&weather!=="SNOW",
   zoom>=14&&night&&season===1&&!["RAIN","SNOW"].includes(weather),zoom>=13,!night&&(season===0||season===2),zoom>=16]
 }
 function controls(box){
  const details=Life.el("details"),head=Life.el("summary","","Nature & crossings");
  details.append(head);box.append(details);
  function render(){
   const level=SET.natureLevel501??1;
   details.replaceChildren(head);
   const row=Life.el("div","life-row");details.append(row);
   ["Essential","Balanced","Lively","Bustling"].forEach((label,i)=>Life.btn(row,label,()=>{
    SET.natureLevel501=i;save();render()
   },level===i));
   if(!level)return;
   const choices=Life.el("div","life-row");details.append(choices);
   names.forEach((name,i)=>Life.btn(choices,name,()=>{
    SET.natureOff501=(SET.natureOff501||0)^(1<<i);save();render()
   },!((SET.natureOff501||0)&(1<<i))));
   details.append(Life.el("small","","Zoom in near water, woodland or streets. Fireflies appear on dry summer nights."))
  }
  render()
 }
 function scan(w,h,flags){
  const layers=map.getStyle()?.layers||[],ids=layers.filter(l=>{
   const src=l["source-layer"];
   return l.type==="fill"&&(src==="water"&&(flags[1]||flags[3])||["landuse","landcover"].includes(src)&&(flags[0]||flags[2]))||
   l.type==="line"&&src==="transportation"&&(flags[0]||flags[5])&&!/casing/i.test(l.id)
  }).map(l=>l.id);
  if(!ids.length)return {};
  const area=[[w*.05,h*.08],[w*.95,h*.92]],out={},roads=[],coast=[];
  const inside=p=>p.x>24&&p.y>30&&p.x<w-24&&p.y<h-30;
  for(const f of map.queryRenderedFeatures(area,{layers:ids}).slice(0,400)){
   const water=f.sourceLayer==="water",road=f.sourceLayer==="transportation",kind=f.properties.class;
   if(road&&!["minor","service","residential","tertiary","secondary","primary"].includes(kind))continue;
   if(!water&&!road&&!["wood","forest","park","grass","meadow"].includes(kind))continue;
   if(road&&roads.length>=20||water&&(!flags[3]||coast.length>=96||kind!=="ocean")||!water&&!road&&out.wood)continue;
   const g=f.geometry;
   const pts=g.type==="LineString"?g.coordinates:g.type==="MultiLineString"||g.type==="Polygon"?g.coordinates[0]:g.type==="MultiPolygon"?g.coordinates[0]?.[0]:null;
   if(!pts)continue;
   for(let i=1;i<Math.min(pts.length,100);i++){
    const a=map.project(pts[i-1]),b=map.project(pts[i]),x=(a.x+b.x)/2,y=(a.y+b.y)/2;
    const len=Math.hypot(a.x-b.x,a.y-b.y);
    if(!inside({x,y})||len<(road?24:6))continue;
    const spot={x,y,angle:Math.atan2(b.y-a.y,b.x-a.x),len};
    if(water){
     if(Math.abs(a.x-b.x)>.05&&Math.abs(a.y-b.y)>.05)coast.push(spot);
     if(coast.length===96)break;
     continue
    }
    if(road)roads.push(spot);else out.wood=spot;
    break
   }
  }
  if(coast.length)out.coast=coast;
  out.road=roads[0];
  if(out.wood)out.deer=roads.find(r=>Math.hypot(out.wood.x-r.x,out.wood.y-r.y)<120);
  if(out.deer&&out.road)out.road=roads.find(r=>distM(...map.unproject([r.x,r.y]).toArray(),...map.unproject([out.deer.x,out.deer.y]).toArray())>40);
  if(flags[1]||flags[2]){
   const fills=layers.filter(l=>ids.includes(l.id)&&l.type==="fill").map(l=>l.id);
   if(fills.length)for(const [fx,fy] of [[.5,.5],[.3,.6],[.7,.4],[.25,.35],[.75,.65],[.5,.8]]){
    const x=w*fx,y=h*fy;
    for(const f of map.queryRenderedFeatures([x,y],{layers:fills})){
     if(f.sourceLayer==="water")out.lake={x,y};
     else if(["wood","forest","park","grass","meadow"].includes(f.properties.class))out.grove={x,y}
    }
   }
  }
  return out
 }
 function paint(c,w,h,f,s,t,n,south,minutes=t,bearing=0){
  function dot(x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
  function at(p,fn){c.save();c.translate(p.x,p.y);c.rotate(p.angle||0);fn();c.restore()}
  if(f[3]){
   const width=4+3*Math.cos(2*Math.PI*minutes/745.2);
   for(const spot of s.coast||(s.shore?[s.shore]:[]))at(spot,()=>{
    c.lineCap="round";c.beginPath();c.moveTo(-spot.len/2,0);c.lineTo(spot.len/2,0);
    c.strokeStyle="#ead097b8";c.lineWidth=width;c.stroke();
    c.strokeStyle="#fffbe498";c.lineWidth=.7;c.stroke()
   })
  }
  if(f[1]&&s.lake)at(s.lake,()=>{
   for(let i=0;i<=n;i++){
    const x=Math.sin(t/6)*10-11*i,y=(i%2)*9;
    dot(x,y+2,8,3,"#25486344");dot(x,y,6,3,"#fff8e6");dot(x-1,y,4,2,"#adaba3");
    dot(x+4,y-3,1.5,4,"#273946");dot(x+5,y-7,2.4,2,"#273946");dot(x+7,y-7,1.5,.8,"#273946");dot(x+4,y-6,.8,.8,"white")
   }
  });
  if(f[2]&&s.grove)at(s.grove,()=>{
   for(let i=0;i<n*4;i++){
    const x=27*Math.sin(t/4+i*5),y=17*Math.cos(t/3+i*3);
    dot(x,y,3,3,"#ffee7044");dot(x,y,1.2,1.2,Math.sin(t*2+i)>0?"#fff585":"#ffef8680")
   }
  });
  if(f[0]&&s.deer&&t%48<6)at(s.deer,()=>{
   c.translate(0,(t%48-3)*7);
   for(const x of [-4,4])for(const y of [-2,2])dot(x,y,1,1.7,"#533526");
   dot(0,0,3.6,6,"#ac653a");dot(0,-5,2,2,"white");dot(0,6,3.2,3,"#c3804a");
   for(const x of [-3,3])dot(x,4,1.5,1,"#80462b");dot(0,9,1,1,"#322520")
  });
  if(f[5]&&s.road)at(s.road,()=>{
   c.fillStyle="#fffff5dd";for(let i=-3;i<=3;i++)c.fillRect(-4,i*2.6,8,1.6);
   if(t%12<5){const y=(t%12-2.5)*5;dot(0,y,3.2,3.2,"#553831");dot(0,y+.8,2.5,2.5,"#ffd4af")}
  });
  if(f[4]&&minutes%44<11){
   const shift=minutes%44/11,dir=south?1:-1;
   c.save();c.translate(w/2,h/2);c.rotate(-bearing*Math.PI/180);
   c.translate(w*(shift-.5)*.5,h*dir*(shift-.5));
   c.strokeStyle="#3b4651e6";
   for(let i=-4;i<=4;i++){
    const x=i*12,y=-dir*Math.abs(i)*10,flap=Math.sin(minutes*4+i)*2;
    for(const side of [-1,1]){
     c.beginPath();c.moveTo(x,y);c.lineTo(x+side*2.1,y+dir*1.2);c.lineTo(x+side*5.1,y+flap);c.lineWidth=1.4;c.stroke()
    }
   }
   c.restore()
  }
 }
 function draw(c,w,h,z,center,now){
  crossing=null;
  const level=Math.min(3,Math.max(0,SET.natureLevel501??1));if(!level)return;
  if(lastMap!==map){lastMap=map;scanKey='';sites={};map.on("moveend",()=>{scanKey=""});map.on("idle",()=>{if(!dirtyAt)scanKey=""})}
  const season=Climate.season(center.lat,Math.floor(state.minutes/1440));
  const f=visible(z,isNight(null),solarHour(center.lat,center.lng),season,WX.w).map((v,i)=>v&&!((SET.natureOff501||0)&(1<<i)));
  if(!f.some(Boolean)||map.isMoving())return;
  const key=[w,h,z,center.lat,center.lng,...f].join("/");
  if(scanKey!==key){scanKey=key;dirtyAt=now+360;sites={}}
  if(dirtyAt&&now>=dirtyAt){dirtyAt=0;if(f.some((v,i)=>v&&i!==4))sites=scan(w,h,f)}
  const t=state.minutes%1440,site=activeSite(f,sites,t);
  if(site)crossing=map.unproject([site.x,site.y]);
  c.save();try{paint(c,w,h,f,sites,t,level,(season===2)!==(center.lat<0),state.minutes,map.getBearing())}finally{c.restore()}
 }
 function activeSite(f,s,t){
  if(f[0]&&s.deer&&t%48>=1.2&&t%48<=4.8)return s.deer;
  if(f[5]&&t%12>=.6&&t%12<=4.4)return s.road
 }
 function limit(p,x,y,left,site=crossing){
  if(!site)return left;
  const mx=MPD_Y*Math.cos(p.lat*Math.PI/180),dx=(x-p.lng)*mx,dy=(y-p.lat)*MPD_Y;
  const sx=(site.lng-p.lng)*mx,sy=(site.lat-p.lat)*MPD_Y,d=Math.hypot(sx,sy),len=Math.hypot(dx,dy);
  if(d<2||d>left+18||!len||sx*dx+sy*dy<=0)return left;
  const k=Math.min(1,d/len);
  return Math.hypot(dx*k-sx,dy*k-sy)<7?Math.min(left,Math.max(0,d-13)):left
 }
 return {draw,controls,visible,paint,activeSite,limit,get crossing(){return crossing}}
})();