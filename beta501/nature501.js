// Sample only visible features after the map settles. No additional tile requests.
const Nature501=(()=>{
 const names=["Deer","Geese","Fireflies","Tides","Migration","Crosswalks"];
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
  const area=[[w*.05,h*.08],[w*.95,h*.92]],out={},roads=[];
  const inside=p=>p.x>24&&p.y>30&&p.x<w-24&&p.y<h-30;
  for(const f of map.queryRenderedFeatures(area,{layers:ids}).slice(0,400)){
   const water=f.sourceLayer==="water",road=f.sourceLayer==="transportation",kind=f.properties.class;
   if(road&&!["minor","service","residential","tertiary","secondary","primary"].includes(kind))continue;
   if(!water&&!road&&!["wood","forest","park","grass","meadow"].includes(kind))continue;
   if(road&&roads.length>=20||water&&out.shore||!water&&!road&&out.wood)continue;
   const g=f.geometry;
   const pts=g.type==="LineString"?g.coordinates:g.type==="MultiLineString"||g.type==="Polygon"?g.coordinates[0]:g.type==="MultiPolygon"?g.coordinates[0]?.[0]:null;
   if(!pts)continue;
   for(let i=1;i<Math.min(pts.length,100);i++){
    const a=map.project(pts[i-1]),b=map.project(pts[i]),x=(a.x+b.x)/2,y=(a.y+b.y)/2;
    const len=Math.hypot(a.x-b.x,a.y-b.y);
    if(!inside({x,y})||len<(road?24:6))continue;
    const spot={x,y,angle:Math.atan2(b.y-a.y,b.x-a.x),len};
    if(road)roads.push(spot);else if(water)out.shore=spot;else out.wood=spot;
    break
   }
  }
  out.road=roads[0];
  if(out.wood)out.deer=roads.find(r=>Math.hypot(out.wood.x-r.x,out.wood.y-r.y)<120);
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
 function paint(c,w,h,f,s,t,n,autumn){
  function dot(x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
  function at(p,fn){c.save();c.translate(p.x,p.y);c.rotate(p.angle||0);fn();c.restore()}
  if(f[3]&&s.shore)at(s.shore,()=>{
   c.fillStyle="rgba(255,255,239,.68)";c.fillRect(-Math.min(s.shore.len,55)/2,1.5*Math.sin(t/15),Math.min(s.shore.len,55),1.6)
  });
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
  if(f[0]&&s.deer&&t%24<7)at(s.deer,()=>{
   c.translate(0,(t%24-3.5)*6);
   for(const x of [-4,4])for(const y of [-2,2])dot(x,y,1,1.7,"#533526");
   dot(0,0,3.6,6,"#ac653a");dot(0,-5,2,2,"white");dot(0,6,3.2,3,"#c3804a");
   for(const x of [-3,3])dot(x,4,1.5,1,"#80462b");dot(0,9,1,1,"#322520")
  });
  if(f[5]&&s.road)at(s.road,()=>{
   c.fillStyle="#fffff5dd";for(let i=-3;i<=3;i++)c.fillRect(-4,i*2.6,8,1.6);
   if(t%12<5){const y=(t%12-2.5)*5;dot(0,y,3.2,3.2,"#553831");dot(0,y+.8,2.5,2.5,"#ffd4af")}
  });
  if(f[4]&&t%36<16)for(let i=-n-1;i<=n+1;i++){
   const x=t%36/16*(w+80)-40-Math.abs(i)*11,y=h*(autumn?.25:.58)+i*9+(autumn?1:-1)*x*.12;
   c.strokeStyle="#344255";c.lineWidth=1.4;c.beginPath();c.moveTo(x-4,y-Math.sin(t*4+i)*3);c.lineTo(x,y);c.lineTo(x+4,y-Math.sin(t*4+i)*3);c.stroke()
  }
 }
 function draw(c,w,h,z,center,now){
  const level=Math.min(3,Math.max(0,SET.natureLevel501??1));if(!level)return;
  if(lastMap!==map){lastMap=map;map.on("moveend",()=>{scanKey=""});map.on("idle",()=>{if(!Object.keys(sites).length)scanKey=""})}
  const season=Climate.season(center.lat,Math.floor(state.minutes/1440));
  const f=visible(z,isNight(null),solarHour(center.lat,center.lng),season,WX.w).map((v,i)=>v&&!((SET.natureOff501||0)&(1<<i)));
  if(!f.some(Boolean)||map.isMoving())return;
  const key=[w,h,z,center.lat,center.lng,...f].join("/");
  if(scanKey!==key){scanKey=key;dirtyAt=now+360;sites={}}
  if(dirtyAt&&now>=dirtyAt){dirtyAt=0;if(f.some((v,i)=>v&&i!==4))sites=scan(w,h,f)}
  c.save();try{paint(c,w,h,f,sites,state.minutes%1440,level,season===2)}finally{c.restore()}
 }
 return {draw,controls,visible,paint}
})();