const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require("fs"),path=require("path"),http=require('http'),assert=require("assert");
const dir=path.resolve(__dirname,"..");
const srv=http.createServer((req,res)=>{
 const f=req.url.split('?')[0].slice(1)||'index.html';
 if(!/^[\w.-]+\.(html|js|css|ttf)$/.test(f)||!fs.existsSync(path.join(dir,f))){res.writeHead(404).end();return}
 res.setHeader('Content-Type',({'js':'application/javascript','html':'text/html; charset=utf-8','css':'text/css','ttf':'font/ttf'})[f.split('.').pop()]);
 res.end(fs.readFileSync(path.join(dir,f)));
}).listen(0,"127.0.0.1");
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']});
try{
 const p=await browser.newPage({viewport:process.env.TABLET?{width:1024,height:768}:{width:390,height:844}});
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.stack.slice(0,350))});
 await p.route('**/*',r=>{const u=r.request().url();return u.startsWith('http://127.0.0.1')?r.continue():u.includes('maplibre-gl@')?r.fulfill({path:u.endsWith('.css')?process.env.MAP_CSS||require.resolve('maplibre-gl/dist/maplibre-gl.css'):process.env.MAP_JS||require.resolve('maplibre-gl/dist/maplibre-gl.js'),contentType:u.endsWith('.css')?'text/css':'application/javascript'}):u.includes('openfreemap.org/styles')?r.fulfill({json:{version:8,sources:{},layers:[{id:'bg',type:'background',paint:{'background-color':'#e2edd7'}}]}}):r.abort()});
 const url='http://127.0.0.1:'+srv.address().port+'/';
await p.goto(url);
await p.waitForFunction(()=>typeof CloudMenu!=="undefined")
const {execFileSync}=require('node:child_process');
const {CONVERT_CP,CONVERT_JAVA,CASE_DIR}=process.env;
function convert501(town){
 const src=path.join(CASE_DIR,'fixture-web.json'),dst=path.join(CASE_DIR,'fixture-android.json');
 fs.writeFileSync(src,JSON.stringify({app:'lifesim',web:1,state:JSON.stringify(town)}));
 execFileSync(CONVERT_JAVA,['-cp',CONVERT_CP,'Test500',src,dst]);
 return JSON.parse(fs.readFileSync(dst,'utf8'))
}
if(process.env.PROBE501){
 const d=process.env.PROBE501;
 execFileSync(CONVERT_JAVA,["@args","StayProbe"],{cwd:d});
 const stay=JSON.parse(fs.readFileSync(path.join(d,"stay-result.json"),"utf8"));
 await p.evaluate(env=>{
  const old=state,open=openHomeInside;
  try{
   state=CloudMenu.convert(env);
   for(const person of state.people){
    let entered=false;
    openHomeInside=home=>{
     if(home.homeName!=="Sunrise"||inHere(home).length!==2||state.pets.filter(pt=>atRetreat501(pt,home)).map(p=>p.id).join()!=="71")throw Error("guest or pet mismatch");
     entered=true
    };
    Life.inside(person);
    if(!entered)throw Error("no interior")
   }
   const host=state.people[0];host.lng-=.1;
   if(inHere({retreatKey:state.retreats[0].key}).includes(host))throw Error("visitor still at home")
  }finally{state=old;openHomeInside=open}
 },stay);
 console.log("Native and web Go inside, travelers and selected same-name pet PASS");
  const split=JSON.parse(JSON.parse(fs.readFileSync(path.join(d,"fixture-split.json"),"utf8")).state);
 execFileSync(CONVERT_JAVA,["@args","RailProbe"],{cwd:d});
 const native=JSON.parse(fs.readFileSync(path.join(d,"preview.json"),"utf8"));
 const edges=paths=>[...new Set(paths.flatMap(ps=>ps.slice(1).map((p,i)=>[p.join(","),ps[i].join(",")].sort().join("|"))))].sort();
 const preview=await p.evaluate(town=>{
  const old=state,build=BUILD.on,bx=BX,saveFn=save;
  try{
   save=()=>{};state=town;BUILD.on=true;BX={...BX,kind:"train",mode:"join",jundo:[]};bxReset();
   const initial=JSON.stringify(railLines()),start=()=>previewSplit501(railLines()[0],1,[-75,40]);
   if(!start()||JSON.stringify(railLines())!==initial)throw Error("mutating preview");
   const draft=railGeo().features.map(f=>f.geometry.coordinates);
   bxAct("cancelRail");
   if(BX.preview||railGeo().features[1].geometry.coordinates[2][1]===40)throw Error("cancel");
   start();railLines()[0].name="Changed";bxAct("confirmRail");
   if(railLines()[0].name!=="Changed"||BX.preview)throw Error("stale");
   start();bxAct("confirmRail");
   if(JSON.stringify(railLines().map(l=>l.pts))!==JSON.stringify(draft))throw Error("committed path");
   return draft
  }finally{save=saveFn;state=old;BUILD.on=build;BX=bx;drawRail();buildUI()}
 },split);
 assert.deepEqual(edges(preview),edges(native));
 console.log("Android and browser split preview, cancel, stale edit and confirm PASS")
}
const clocks=JSON.parse(execFileSync(CONVERT_JAVA,['-cp',CONVERT_CP,'ClockCheck501'],{maxBuffer:2000000}));
const output=await p.evaluate(()=>{
 const result=[];
 for(const kind of ["train","bus","ferry"])for(const direction of [-1,0,1]){
  const line=Transit501.clock([0,900,2700,4800],4800,kind,{direction});
  for(let tick=0;tick<5760;tick++){
   const time=tick/4,[d,dir]=line.at(1,time);result.push(Math.round(d*1000)*dir);
   if(tick%24===0){
    const depart=line.next(1,direction>=0,time);
    result.push(Math.round(depart*100000),Math.round(line.next(1,direction>=0,depart+.001)*100000))
   }
  }
 }
 const s=Transit501.clock([0,900,2700],2700,"bus",{weekday:"Night",weekend:"Night"});
 if(s.active(720)||!s.active(1400)||s.next(0,true,720)<1260)throw Error("overnight service");
 return result
});
assert.equal(output.length,clocks.length);
for(let i=0;i<output.length;i++)assert.equal(output[i],clocks[i],"clock mismatch "+i);
console.log("51840 vehicle states and 4320 departures including missed service PASS");
await p.evaluate(()=>{
 const old=VEH,minutes=state.minutes;
 try{
  VEH=[];
  const line=(a,b,x,offset)=>{
   const pts=[[x,40],[x+.01,40]],cum=polyLen(pts);
   VEH.push({unit501:0,icon:"bus",line:{pts,stops:[0,1],name:a+b},source501:{stops:[{id:a},{id:b}]},cum,
    sched:Transit501.clock(cum,cum[1],"bus",{direction:1,dwell:offset},1)})
  };
  line("a","b",-75,.5);line("b","c",-74.99,1);
  const route=t=>Transit501.journey("bus","a","c",t);
  const first=route(100),late=route(first[0].dep+.1);
  if(first.length!==2||late[0].dep<=first[0].dep||late[1].dep<late[0].at||Transit501.journey("bus","c","a",100))throw Error("connection timing");
  let rider={money:12,lat:40,lng:-75,trip:{service501:{kind:"bus",from:"a",to:"c",fare:3,x:-75,y:40}}};
  state.minutes=first[0].dep+.1;
  Transit501.advance(rider,1);
  rider=JSON.parse(JSON.stringify(rider));
  state.minutes=late[0].at;
  Transit501.advance(rider,1);
  if(Math.abs(rider.lng+74.99)>1e-7||!rider.trip.service501.status.includes("Changing"))throw Error("wrong transfer");
  state.minutes=(late[1].dep+late[1].at)/2;
  Transit501.advance(rider,1);
  if(Math.abs(rider.lng+74.985)>1e-7||rider.money!==9)throw Error("boarding");
  state.minutes=late[1].at;
  if(Transit501.advance(rider,1))throw Error("arrival")
 }finally{VEH=old;state.minutes=minutes}
});
console.log("Late boarding, saved passenger, transfer and single fare PASS");
await p.evaluate(()=>{
 const p={lat:0,lng:0},site={lng:0,lat:30/MPD_Y};
 const flags=[true,false,false,false,false,true],sites={deer:site,road:{}};
 if(Nature501.activeSite(flags,sites,3)!==site||Nature501.activeSite(flags,sites,15)!==sites.road||Nature501.activeSite(flags,sites,6))throw Error("crossing times");
 if(Math.abs(Nature501.limit(p,0,.001,80,site)-17)>.01||Nature501.limit(p,0,-.001,80,site)!==80||Nature501.limit(p,.001,0,80,site)!==80)throw Error("yield direction")
});
console.log("Deer, crosswalk timing and road approach PASS");
const timing=JSON.parse(execFileSync(CONVERT_JAVA,['-ea','-cp',CONVERT_CP,'School501']));
assert.deepEqual(await p.evaluate(()=>{
 const c=School501.clock([.25,.25,.75],23),out=[];
 for(let i=0;i<3;i++)for(let m=0;m<5760;m++)out.push(c.stage(i,m/4,442,905,900,true,true));
 for(let m=0;m<=92;m++){const [f,stopped]=c.at(m/4);out.push(Math.round(f*1000000),stopped)}
 return out
}),timing);
await p.evaluate(()=>{
 const saved=state,route=vehRoute,school=placeById;
 try{
  const campus={id:"test",type:"SCHOOL",x:-75,y:40,name:"Harbor School"};
  placeById=id=>id==="test"?campus:null;
  let calls=0;
  vehRoute=(x,y,a,b)=>{calls++;return [[x,y],[a,b]]};
  let day=0;while(weekdayOf(day*1440)>=5||holidayOn(dateOfDay(day)))day++;
  const people=[1,2,3].map(id=>({id,age:12,schoolBus501:id!==3,home:{lng:-75,lat:40.01},lng:-75,lat:40.01,sched:[{s:0,d:31,k:"HOME"},{s:480,d:31,k:"VISIT",b:"test"},{s:900,d:31,k:"HOME"}]}));
  state={minutes:day*1440+300,people,places:[campus],pets:[],speed:0};
  const at=h=>{state.minutes=day*1440+h;School501.tick(h*1000);for(const kid of people)School501.move(kid,1)};
  at(301);at(302);at(303);
  if(calls!==2||!School501.schedule(people[0]).includes("drop-off")||School501.schedule(people[2]))throw Error("shared pickup or opt out");
  at(456);if(!statusText(people[0]).startsWith("Waiting for bus"))throw Error("waiting");
  at(464);if(!people.slice(0,2).every(q=>School501.status(q)?.riding)||people[0].lat!==people[1].lat)throw Error("boarding");
  at(465);if(people[0].lat!==40||School501.status(people[0]).riding)throw Error("arrival");
  at(906);if(!School501.status(people[0]).riding)throw Error("return");
  at(920);if(people[0].lat!==40.01)throw Error("drop off");
  state.snowDay=day;School501.refresh();at(921);if(School501.status(people[0]))throw Error("snow day");
  const a=people[0];a.route=[];a.routeAt=Date.now();a.rkey="home";a.lng=-75.02;
  if(walkHome(a,1000)||a.lng!==-75.02||!statusText(a).includes("Waiting"))throw Error("road gap");
  const pet={id:71,owner:1,paw:{water:80},hunger:.4,happy:.4};
  state.people=[a];state.pets=[pet];petTick(60);
  if(pet.paw.water!==77||Math.abs(pet.hunger-.36)>.001)throw Error("care away");
  a.lng=a.home.lng;a.asleep=true;petTick(60);
  if(Math.abs(pet.hunger-.66)>.001||pet.paw.water!==77)throw Error("home care");
  a.getaway={};petTick(60);if(!pet.care501.clean||pet.happy!==1||pet.paw.water!==100)throw Error("holiday care");
 }finally{state=saved;vehRoute=route;placeById=school;School501.refresh()}
});
console.log("School clock, sibling pickup, opt-out, return, closures, disconnected walk and pet care PASS");
const home={lat:40,lng:-75},fixture={trackDraft501:{mode:"track",pins:[[-75,40],[-75,40.01]]},minutes:1600,mainId:1,people:[
 {home,id:1,name:"Sam",lat:40.01,lng:-75.01,money:432,travelPhotos:[{at:1200,label:"Picnic",place:"Park",faces:[{name:"Sam",look:{hairStyle:7,glasses:true}}]}],origin501:"5000000123",bm:9,bd:13,social:27,hygiene:45,venueCounts:{park:5},items:["art:Sun, moon","kite","kite"],xp:{ART:99},garage501:[{model:"SEDAN"}],familyIds:[2],sched:[{s:0,k:"SLEEP",d:1},{s:1320,k:"SLEEP",d:3},{s:800,k:"WORK",d:2}],dayPlans:{3:[{s:480,k:"WORK",b:"park"}]},shift:2},
 {home,id:2,schoolBus501:false,name:"Alex",lat:40,lng:-75,money:100,carOwner:1}],
 pets:[{id:71,name:"Flo",kind:"DOG",owner:1,hunger:.73,happy:.61,born:9,care501:{energy:.72,fed:1,clean:true},paw:{look:{fur:2},water:67,trail:[{t:1120,why:"Feed pet"}]}}],
 threads:[{ids:[1,2],log:[{text:"Back soon",at:1500,by:1,react:{2:"Heart"}}]}],
 cal:[{start:2000,title:"Lunch",pid:1,weekly:true}],vacs:[{charId:2,startAbs:3900,dest:"the beach",days:2,cost:99}],
 disp:{rigs:[{id:8,type:"ENGINE",st:"Firehouse"}],calls:[{kind:"CAT_TREE",id:4,x:-75,y:40,start:1580,state:1,stage:0,work:3,resp:[{pid:1,rigId:8,svc:"FIRE",stage:2,cx:-75.01,cy:40.01}]}]},
 replay501:{enabled:true,rows:[[610,"p1","Sam","Reading",40,-75,"","a"],[620,"p1","Sam","Walking",40.01,-75.01,"","a"]]}};
await p.evaluate(()=>{
 const r=newRoom(1,6,2,11,6,0,0),hall=newRoom(6,2,2,6,6,0,0);
 const l={rooms:[r,hall],open:new Set(),doors:new Set(),furn:[{type:"stairs",x:2,y:2,rot:0}]};
 const plan=hbPlanResize(l,r,5,2,11,6);
 if(!plan||plan.diff!==0||hall.x1!==6)throw Error("stair preview or price");
 plan.commit();
 if(hall.x1!==5||r.x0!==5||!l.open.has(vEdge(5,3)))throw Error("stair strip");
 hall.type=0;if(hbCanResizeRoom(l,r,4,2,11,6))throw Error("normal room");
 hall.type=6;l.furn.push({type:"nightstand",x:4,y:3,rot:0});
 if(hbCanResizeRoom(l,r,4,2,11,6))throw Error("occupied landing");
 l.furn.pop();hbResizeRoom(l,r,2,2,11,6);
 if(l.rooms.length!==1||l.furn.length!==1)throw Error("stair loss");
});
fixture.busLines=[{id:"bus-alpha",name:"Shore",pts:[[-75,40],[-74.99,40],[-74.95,40.01]],stops:[{id:"north",name:"North",x:-75,y:40},{id:"south",name:"South",x:-74.95,y:40.01}],stopIdx:[0,2]}];
fixture.rail={lines:[{id:"through",name:"Through",pts:[[-75,40],[-74.99,40],[-74.98,40]],stops:[0,1,2]},{id:"branch",name:"Branch",pts:[[-74.99,40],[-75,40.03]],stops:[0,1]}]};
fixture.threads[0].pins=[2];fixture.threads[0].mute=[1];fixture.threads[0].unread=[2];
Object.assign(fixture.rail.lines[0],{service501:{direction:-1,weekday:"Peak",weekend:"Off"},fleet501:3,color:"#fe8811"});
fixture.rail.level=2;
fixture.threads[0].log[0].seen={2:true};
fixture.threads[0].log.push({by:1,text:"Back soon",at:1500,seen:{},quote:"See you",photo:true});
fixture.patients=[{id:"out",hospital:"h",start:900,end:1600,name:"M",why:"Checkup"},{id:"in",hospital:"h",start:1520,end:1660,name:"P",why:"Observation"}];
fixture.patients.push({...fixture.patients[1]});
fixture.people[0].travelPhotos[0].faces.push({name:"Smith, Amy",look:{hairStyle:4}});
let town=fixture,serial;
await p.evaluate(()=>{
 const history=Array.from({length:20},(_,i)=>({i,notes:"🌊".repeat(12000)}));trimHistory501(history);
 if(history.length!==5||history.at(-1).i!==4||new TextEncoder().encode(JSON.stringify(history)).length>262144)throw Error("history cap");
 const past=state.patients;
 completeCall({state:2});
 if(past!==state.patients)throw Error("duplicate call");
});

for(let i=0;i<2;i++){
 const env=convert501(town),a=JSON.parse(env.state);
 const hosp=JSON.parse(env.hosp);
 assert.deepEqual(hosp.p.map(x=>x.id),["in"]);assert.deepEqual(hosp.past501.map(x=>x.id),["out"]);
 const msgs=a.characters[0].connected473.texts;
 assert.equal(msgs.length,2);assert.notEqual(msgs[0].mid,msgs[1].mid);
 assert.equal(msgs[0].to,"Alex");assert.equal(msgs[0].author,"Sam");assert.equal(a.characters[1].connected473.texts[0].to,"Sam");
 serial??=msgs[0].mid;assert.equal(msgs[0].mid,serial);
 assert.equal(a.characters[0].dayPlans[0].day,3);
 assert.equal(a.incidents[0].crew[0].id,1);
 assert.equal(a.calEvents[0].t,2000);
 assert.equal(a.vacations[0].s,3900);
 town=await p.evaluate(env=>CloudMenu.convert(env),env);
 const s=town.people[0];assert.deepEqual(town.trackDraft501,fixture.trackDraft501);
 assert.deepEqual(town.rail.lines.map(({id,pts,stops})=>({id,pts,stops})),fixture.rail.lines.map(({id,pts,stops})=>({id,pts,stops})));
 assert.equal(town.busLines[0].id,"bus-alpha");assert.deepEqual(town.busLines[0].pts,fixture.busLines[0].pts);
 assert.deepEqual(town.busLines[0].stops.map(s=>s.id),["north","south"]);
 assert.deepEqual(town.pets[0],fixture.pets[0]);
 assert.equal(town.rail.level,2);assert.deepEqual(town.rail.lines[0].service501,{direction:-1,weekday:"Peak",weekend:"Off"});
assert.equal(town.rail.lines[0].fleet501,3);assert.equal(town.rail.lines[0].color,"#fe8811");
assert.equal(town.people[1].schoolBus501,false);assert.equal(s.schoolBus501,true);assert.equal(s.shift,2);assert.equal(s.dayPlans[3][0].b,"park");
 assert.equal(s.garage501[0].model,"SEDAN");assert.equal(town.people[1].items?.length||0,0);
 const schedule=await p.evaluate(person=>[0,1,2,3,7].map(day=>itemsForDay(person,day).map(q=>[q.s,q.k])),s);
 assert.deepEqual(schedule,[[[0,"SLEEP"],[420,"HOME"],[1320,"SLEEP"]],[[420,"HOME"],[800,"WORK"],[1320,"SLEEP"]],[[0,"HOME"]],[[480,"WORK"]],[[0,"SLEEP"],[420,"HOME"],[1320,"SLEEP"]]]);
 assert.equal(town.minutes,1600);assert.equal(s.money,432);
 assert.deepEqual([s.origin501,s.bm,s.bd,s.social,s.hygiene,s.venueCounts.park],["5000000123",9,13,27,45,5]);
 assert.equal(town.importCalls[0].resp[0].rigId,8);
 assert.equal(town.disp.rigs[0].type,"ENGINE");assert.equal(s.lat,40.01);
 assert.equal(s.travelPhotos[0].faces[0].look.hairStyle,7);assert.equal(s.travelPhotos[0].place,"Park");assert.equal(s.xp.ART,99);assert.equal(s.garage501.length,1);assert.deepEqual(s.items,fixture.people[0].items);
 assert.deepEqual(s.familyIds,[2]);assert.equal(town.pets[0].id,71);assert.equal(town.people[1].carOwner,1);
 assert.equal(town.threads[0].log[0].react[2],"Heart");
 assert.equal(s.travelPhotos[0].faces[1].name,"Smith, Amy");assert.equal(s.travelPhotos[0].at,1200);
 assert.equal(town.threads[0].log.length,2);assert.equal(town.threads[0].log[0].seen[2],true);
 assert.equal(town.threads[0].log[1].quote,"See you");assert.equal(town.threads[0].log[1].photo,true);
 assert.deepEqual(town.threads[0].pins,[2]);assert.deepEqual(town.threads[0].mute,[1]);assert.deepEqual(town.threads[0].unread,[2]);
 assert.deepEqual(town.patients.map(x=>[x.id,x.start,x.end]),[["out",900,1600],["in",1520,1660]]);
 assert.equal(town.people[1].money,100);
 assert.deepEqual(town.replay501,fixture.replay501);
 town.disp.calls=town.importCalls;town.importCalls=[]
}
const discharged=convert501({...town,minutes:1660}),records=JSON.parse(discharged.hosp);
assert.equal(records.p.length,0);assert.equal(records.past501.length,2);
assert.equal(JSON.parse(discharged.state).characters[0].money,432);
console.log("Read receipts, pins, mute, duplicate sends, album subjects, discharge boundary, repeat import and UTF-8 history PASS");
let apartment=structuredClone(fixture);
apartment.name="Harbor";apartment.people[0].unitKey="unit-bay";
const upper={v:2,r:[{t:1,a:2,b:2,c:8,d:8,f:0,k:0,x:[[8,2,10,5]],wall487:3}],i:[{t:"bed_s",x:3,y:3,r:0,u:9,item493:"unique",finish493:321}],s:[{c:1,u:9,k:0}]};
const lower={v:2,r:[{t:1,a:2,b:2,c:8,d:8,f:0,k:0}],i:[{t:"stairs",x:2,y:2,u:1,r:0}],L:{1:upper}};
apartment.homes={"unit-bay":lower,"draft-unit-bay":structuredClone(lower)};
apartment.homes["draft-unit-bay"].L[1].r[0].f=2;
apartment.blocks492=[{name:"Harbor",id:"block",lat:40,lng:-75,owner:1,units:[{key:"unit-bay",name:"Bay",floor:2,notes:{"1/0":"Window seat"},versions:[{data:lower,at:1111,label:"Original",notes:{"1/0":"First night"}}]}]}];
for(let i=0;i<2;i++){
 const copy=convert501(apartment);
 apartment=await p.evaluate(env=>CloudMenu.convert(env),copy);
 assert.equal(apartment.name,"Harbor");
 const unit=apartment.blocks492[0].units[0];
 assert.equal(unit.notes["1/0"],"Window seat");
 assert.equal(unit.versions[0].notes["1/0"],"First night");
 assert.equal(apartment.people[0].unitKey,"unit-bay");assert.equal(apartment.people[0].money,432);
 assert.equal(apartment.homes["draft-unit-bay"].L[1].r[0].f,2);
 assert.equal(apartment.homes["unit-bay"].L[1].r[0].f,0);
 const edited=await p.evaluate(raw=>hbToJson(hbFromJson(raw)),apartment.homes["unit-bay"].L[1]);
 assert.deepEqual(edited.s,upper.s);assert.equal(edited.i[0].item493,"unique");assert.equal(edited.i[0].finish493,321);
 assert.equal(edited.r[0].wall487,3);assert.deepEqual(edited.r[0].x,upper.r[0].x);
}
console.log("Apartment draft, floor notes, bed assignment, walls and furniture identity PASS");
const holiday=structuredClone(fixture);
delete holiday.disp;delete holiday.vacs;
holiday.retreats=[{id:"cottage20",name:"Sunrise",key:"vac-cottage20",owner:1,lng:-74,lat:41,price:1200,"Pet supplies":2}];
holiday.people.push({...structuredClone(holiday.people[1]),id:3,name:"Guest",home:{lat:39,lng:-75},lat:39,lng:-75});
holiday.people.forEach((q,i)=>{
 q.age=30;q.mode="Car";q.fuel=1;
 if(i===1){q.lat=holiday.people[0].lat;q.lng=holiday.people[0].lng}
 q.getaway={id:"cottage20",name:"Sunrise",phase:"out",days:2,party:[1,2,3],pets:[71]};
});
const copyTown=async data=>p.evaluate(env=>CloudMenu.convert(env),convert501(data));
{
 let a=structuredClone(fixture);delete a.disp;
 Object.assign(a.people[0],{mode:"Car",lng:-75.02,homeTask:{name:"Go home"}});
 a=await copyTown(a);
 assert.equal(a.people[0].driveQueue501[0].name,"Go home");
 a.people[0].driveQueue501.unshift({name:"Stop",mode:"CAR",lat:40,lon:-75.01,duration:15});
 a=await copyTown(a);
 a=await p.evaluate(t=>{
  const old=state,route=routeXY,node=nodeAt,speed=spd,step=stepSig;
  try{
   state=t;const driver=t.people[0];
   routeXY=()=>[1];nodeAt=()=>({x:-75.01,y:40});spd=()=>100;
   stepSig=(p,x,y,left)=>{p.lng=(x+p.lng)/2;return -1};
   LifeUI.move(driver,1);
   driver.route=null;
   return t
  }finally{state=old;routeXY=route;nodeAt=node;spd=speed;stepSig=step}
 },a);
 a=await copyTown(a);
 assert(Math.abs(a.people[0].lng+75.015)<1e-8);
 assert.equal(a.people[0].id,1);
 assert.deepEqual(a.people[0].driveQueue501.map(j=>[j.lon,j.name]),[[-75.01,"Stop"],[-75,"Go home"]]);
 console.log("Private car driver, position, destination and next stop PASS")
}
for(const stage of [1,3]){
 let data=structuredClone(fixture);
 const call=data.disp.calls[0],r=call.resp[0];
 const pts=[[-75.02,40.01],[-75.01,40.01],[-75,40.01],[-75,40]];
 const cum=await p.evaluate(ps=>polyLen(ps),pts);
 Object.assign(r,{stage,pts,cum,tot:cum.at(-1),d:cum[1],leg:stage===1?0:2,sx:pts[0][0],sy:pts[0][1]});
 if(stage===3)call.state=2;
 for(let i=0;i<2;i++){
  data=await copyTown(data);
  const [c]=data.importCalls;
  assert.equal(c.id,4);assert.equal(c.resp.length,1);
  const crew=c.resp[0];assert.deepEqual(crew.pts,pts);assert.equal(crew.leg,r.leg);
  assert(Math.abs(crew.d-r.d)<.01);assert.equal(crew.rigId,8);assert.equal(crew.pid,1);
  assert.deepEqual([crew.cx,crew.cy,crew.stage],[r.cx,r.cy,r.stage]);
 }
 await p.evaluate(({data,stage})=>{
  const old=state,create=svcCarMake,draw=svcCarUpdate;
  try{
   state=data;svcCarMake=()=>({});svcCarUpdate=()=>{};
   const c=data.importCalls[0],r=c.resp[0],x=r.cx;
   respStep(c,r,.05);
   if(stage===1?r.cx<=x:r.cx>=x)throw Error("wrong direction");
   VEH.splice(VEH.indexOf(r.veh),1);
  }finally{state=old;svcCarMake=create;svcCarUpdate=draw}
 },{data,stage})
}
console.log("Emergency crew, incident ID, outbound and return distance and motion PASS");
await p.evaluate(t=>{
 const old=state;
 try{
  state=t;state.minutes=540;state.speed=0;
  RAILSIG=BLSIG="";trainsRebuild();busesRebuild();
  const through=VEH.filter(v=>v.line?.name==="Through");
  if(through.length!==3||through[0].sched.direction!==-1)throw Error("fleet");
  vehTick(0,0);
  Transit501.board();const rows=document.querySelectorAll("dialog details");
  if(rows.length<3)throw Error("missing board");
  for(const row of rows){row.open=true;row.ontoggle()}
  if(!document.querySelector("dialog").innerText.includes("Platform"))throw Error("no platform");
  if(!document.querySelector("dialog").innerText.includes("min wait"))throw Error("no connecting train");
  Life.close()
 }finally{state=old;RAILSIG=BLSIG="";vehKill(v=>v.sched)}
},town);
console.log("Scheduled map vehicles and departure board PASS");
const picnic=structuredClone(fixture);
delete picnic.disp;
picnic.farms490={"800000,-1500000":{margin:8,plot:[["Grill",2,-2,false],["Bench",4,-2,false]]}};
picnic.parties=[{startAbs:1560,minutes:120,activity:"cookout",hostId:1,guests:[1,2],fed:[2]}];
const moved=await copyTown(await copyTown(picnic));
assert.deepEqual(moved.parties[0].fed,[2]);assert.deepEqual(moved.parties[0].guests,[1,2]);
assert.equal(moved.parties[0].hostId,1);assert.deepEqual(moved.farms490["800000,-1500000"].plot,picnic.farms490["800000,-1500000"].plot);
console.log("Yard pieces, cookout and single meal history across two transfers PASS");
const outing=structuredClone(holiday);
for(const q of outing.people){
 delete q.getaway;
 q.tour={stage:"ride",road:true,rental:true,party:[1,2,3],base:{x:-75.03,y:40.03,name:"Seaside"},leaveAbs:2600,end:3200,dest:"the beach"};
}
const resumed=await copyTown(await copyTown(outing));
assert.equal(resumed.people[1].tour.driver501,1);assert.equal(resumed.people[2].tour.driver501,null);
await p.evaluate(data=>{
 const old=state;
 try{
  state=data;state.speed=0;
  const [lead,rider,guest]=state.people,leg=lead.tour.leg;
  leg.pts=[leg.a,[-75.03,40.01],leg.b];leg.cum=polyLen(leg.pts);leg.s=state.minutes-10;leg.e=state.minutes+10;
  tourStep(rider);tourStep(lead);
  if(lead.lng!==rider.lng||lead.lat!==rider.lat||lead.lng===leg.a[0]||guest.lat!==39)throw Error("shared route");
  state.minutes+=12;tourStep(lead);
  if(rider.tour.stage!=="stay"||rider.lng!==lead.lng||guest.tour.stage!=="ride")throw Error("separate arrivals");
 }finally{state=old}
},resumed);
console.log("Road tour driver, rider and independent guest across two imports PASS");
const road=await copyTown(holiday);
assert.equal(road.retreats[0].id,"cottage20");assert.equal(road.retreats[0]["Pet supplies"],2);
assert.equal(road.people[1].getaway.driver501,1);assert.equal(road.people[2].getaway.driver501,null);
assert.equal(road.people[2].lat,39);
await p.evaluate(data=>{
 const saved=state;
 try{
  state=data;
  const [driver,rider,guest]=data.people;
  driver.route=[];driver.rkey="staycottage20";driver.routeAt=Date.now();
  const start=driver.lng;
  Life.move(driver,2);
  if(!driver.getaway.waiting501||driver.lng!==start||!Life.status(driver).includes("Waiting"))throw Error("disconnected road");
  driver.lng+=.001;Life.move(rider,1);
  if(driver.lng!==rider.lng||guest.lat!==39||rider.fuel!==1)throw Error("rider");
  driver.lng=-74;driver.lat=41;Life.move(driver,1);
  if(driver.getaway.phase!=="stay"||rider.getaway.phase!=="stay"||driver.money!==432||rider.money!==100)throw Error("arrival");
 }finally{state=saved}
},road);
const air={from:[-75,40],to:[-74.01,41],ticket:80,minutes:70,label:"Test flight"};
for(const [phase,landed,start] of [["out",null,1580],["out","out",null],["back",null,1560],["back","back",null]]){
 const travel=structuredClone(holiday);
 for(const q of travel.people)Object.assign(q.getaway,{phase,air,landed,flying:start==null?null:{start}});
 const result=await copyTown(travel),g=result.people[0].getaway;
 assert.equal(g.phase,phase);assert.equal(g.landed,landed);assert.equal(g.flying?.start??null,start);
 assert.deepEqual(g.air.from,air.from);assert.deepEqual(g.air.to,air.to);assert.equal(g.air.minutes,70);
 assert.equal(result.people[0].money,432);
}
console.log("Owner drive, shared car, separate guest, road wait and both flight legs PASS");
const trip=structuredClone(fixture);
delete trip.disp;
trip.people.forEach(person=>person.tour={stage:"stay",road:true,party:[1,2],animals:[71],base:{x:-75.01,y:40.01,name:"The beach"},leaveAbs:2900,end:3100,dest:"the beach"});
for(const road of [true,false])for(const rental of road?[true]:[true,false]){
 let stopTown=structuredClone(trip);
 stopTown.places=[{id:"park",type:"PARK",x:-75.012,y:40.013,name:"Bay Park"}];
 for(const q of stopTown.people)Object.assign(q.tour,{road,rental,ap:{x:-75,y:40},dp:[-76,41],flightMin:83,origMode:"Bike",st:{state:2,stop:"park",until:1687}});
 for(let n=0;n<2;n++){
  stopTown=await p.evaluate(env=>CloudMenu.convert(env),convert501(stopTown));
  for(const q of stopTown.people){
   assert.deepEqual([q.tour.st?.stop,q.tour.st?.until,q.lng,q.lat,q.tour.party],["park",1687,-75.012,40.013,[1,2]]);
   if(!road)assert.deepEqual([q.mode,q.tour.flightMin,q.tour.rental],[rental?"Car":"Walk",83,rental]);
  }
 }
 const result=await p.evaluate(town=>{
  const old=state;
  try{
   state=town;state.speed=0;state.minutes=1686;
   for(const q of state.people)tourStep(q);
   const answer=state.people.map(q=>[q.tour.st.state,q.money,q.tourAct.includes("Bay Park")]);
   state.minutes++;tourStep(state.people[0]);answer.push(state.people[0].tour.st.state);
   tourEnd(state.people[0]);answer.push(state.people[0].mode);return answer
  }finally{state=old}
 },stopTown);
 assert.deepEqual(result,[[2,432,true],[2,100,true],0,"Bike"])
}
await p.evaluate(()=>{
 const old=state,roads=roadsReady,noroute=window.NOROUTE,lookup=routeBit,node=nodeAt,next=TR_NEXT;
 try{
  state={minutes:1600};roadsReady=false;window.NOROUTE=true;
  const q={lng:-75,lat:40,mode:"Walk",tour:{}};
  tourLeg(q,[-75.01,40],5);
  if(tourLegStep(q)||q.tourAct!=="Waiting for a route")throw Error("route failure");
  state.minutes+=100;roadsReady=true;TR_NEXT=0;
  routeBit=(a,b,c,bit)=>{if(bit!==4)throw Error("not walking");return {path:[0,1,2]}};
  nodeAt=i=>i===1?null:{x:-75-i*.005,y:40};
  if(tourLegStep(q)||q.lng!==-75||q.tour.leg.pts)throw Error("missing node");
  nodeAt=i=>({x:-75-i*.005,y:40});TR_NEXT=0;state.minutes+=11;
  if(tourLegStep(q)||q.lng!==-75||!q.tour.leg.pts)throw Error("jump after retry");
  state.minutes+=25;if(!tourLegStep(q)||q.lng!==-75.01)throw Error("arrival")
 }finally{state=old;roadsReady=roads;window.NOROUTE=noroute;routeBit=lookup;nodeAt=node;TR_NEXT=next}
});
console.log("Road and flight sightseeing, timed group stops, rental choice, route retry PASS");
const airport=structuredClone(trip);
for(const q of airport.people)Object.assign(q.tour,{stage:"fly2",road:false,rental:true,ap:{x:-75.02,y:40.01},dp:[-76,41],flightMin:83,landAt:1640,origMode:"Bike"});
const flying=await copyTown(airport);
assert.equal(flying.people[0].trip.until,1640);
const landed=await p.evaluate(data=>{
 const old=state;
 try{state=data;state.minutes=1640;
  for(const q of state.people)tourLanded(q);
  return state
 }finally{state=old}
},flying);
for(const person of (await copyTown(landed)).people){
 assert.equal(person.tour.stage,"ride2");assert.equal(person.tour.airportHome501,true);
 assert.deepEqual(person.tour.leg.a,[-75.02,40.01]);assert.deepEqual(person.tour.leg.b,[-75,40]);
}
console.log("Return flight clock and door-to-door airport transfer PASS");
let staying=await p.evaluate(env=>CloudMenu.convert(env),convert501(trip));
for(const person of staying.people){
 assert.deepEqual(person.tour.party,[1,2]);assert.equal(person.tour.stage,"stay");assert.deepEqual(person.tour.animals,[71]);
}
const probe=process.env.PROBE501;
if(probe){
 function native(env,label){
  const file=path.join(probe,label+".json");
  fs.writeFileSync(file,JSON.stringify(env));
  execFileSync(CONVERT_JAVA,["@args","Persist501",file,label+"-"],{cwd:probe});
  return [0,1,2].map(i=>JSON.parse(fs.readFileSync(path.join(probe,label+"-"+i+".json"))))
 }
 const check=(town,t)=>{
  assert.equal(town.minutes,t);
  assert.deepEqual(town.people.map(c=>[c.id,c.money,c.lng,c.lat,c.tour?.stage,c.tour?.party,c.tour?.animals]),
   [[1,432,-75.01,40.01,"stay",[1,2],[71]],[2,100,-75.01,40.01,"stay",[1,2],[71]]])
 };
 const wide=structuredClone(fixture);
 wide.people[0].id=wide.mainId=5000000123;
 wide.pets[0].id=6000000045;wide.pets[0].owner=wide.mainId;
 wide.disp.calls[0].id=7000000067;wide.disp.calls[0].resp[0].pid=wide.mainId;
 wide.threads=[];wide.cal=[];wide.vacs=[];
 const env=convert501(wide),saved=JSON.parse(env.state);
 assert.equal(saved.shared501,1);
 const [wideSave]=native(env,"ids");
 execFileSync(CONVERT_JAVA,["@args","RouteProbe"],{cwd:probe});
 console.log("Native dispatch wait, recovery, recall and hospital route PASS");

 const recovered=await p.evaluate(e=>CloudMenu.convert(e),wideSave);
 assert.equal(recovered.people[0].origin501,"5000000123");
 assert.equal(recovered.pets[0].paw.origin501,"6000000045");
 assert.equal(recovered.importCalls[0].origin501,"7000000067");
 assert.equal(recovered.importCalls[0].resp[0].pid,recovered.people[0].id);
 assert.equal(recovered.pets[0].owner,recovered.people[0].id);
 const driving=structuredClone(fixture);delete driving.disp;
 driving.people[0].driveQueue501=[{name:"Stop",mode:"CAR",lon:-75.004,lat:40.002,duration:15},{name:"Go home",mode:"CAR",lon:-75,lat:40,duration:0}];
 const [driveReload]=native(convert501(driving),"drive");
 const driver=(await p.evaluate(e=>CloudMenu.convert(e),driveReload)).people[0];
 assert.deepEqual(driver.driveQueue501,driving.people[0].driveQueue501);
 assert.equal(driver.lng,driving.people[0].lng);
 console.log("Stable large IDs, crew, owner references and native private car reload PASS");
 const initial=structuredClone(trip);
 for(const c of initial.people){c.lat=40.01;c.lng=-75.01}
 const browserHop=(data,advance)=>p.evaluate(async ({data,advance})=>{
  const old=state;
  try{
   const town=data.app?CloudMenu.convert(data):data;
   state=town;
   if(advance)for(let m=0;m<60;m++){town.minutes++;for(const c of town.people)tourStep(c)}
   TownSlots.write(JSON.stringify(town));await TownSlots.flush();
   return JSON.parse(localStorage.getItem(TownSlots.key(TownSlots.active)))
  }finally{state=old}
 },{data,advance});
 const first=await browserHop(initial,false);
 check(first,1600);
 const [start,mid,end]=native(convert501(first),"web-first");
 for(const [env,t] of [[start,1600],[mid,1660],[end,1660]])check(await browserHop(env,false),t);
 const second=await browserHop(start,true);
 check(second,1660);
 const [back]=native(convert501(second),"native-first");
 check(await browserHop(back,false),1660);
 console.log("Native World and Storage plus browser slot, both directions and one hour PASS")
}
const hour=await p.evaluate(town=>{
 state.speed=0;state.minutes=town.minutes+60;
 for(const c of town.people){c.hunger=70;c.energy=70;tourStep(c)}
 return town.people.map(c=>[c.id,c.money,c.tour?.stage])
},staying);
assert.deepEqual(hour,[[1,432,"stay"],[2,100,"stay"]]);
console.log("Grouped tour plus one web hour PASS");
await p.evaluate(t=>{
 state.speed=0;state.minutes=t.minutes;state.replay501=t.replay501;state.mainId=t.mainId;
 document.getElementById("calb").click()
},town);
for(const [label,count] of [["Week",7],["Day",1]]){
 await p.locator("#caltabs").getByText(label,{exact:true}).click({timeout:3000});
 assert.equal(await p.locator("#calbody h4").count(),count)
}
const liveSnapshot=()=>p.evaluate(()=>[map.getCenter().lng,map.getCenter().lat,map.getZoom(),state.speed,state.minutes,state.people.map(q=>q.money),JSON.stringify(state.rels)]);
const beforeReplay=await liveSnapshot();
await p.evaluate(()=>{
 NODES.demo501={x:-75.003,y:40.001,n:["end501"],m:[1]};
 NODES.end501={x:-74.997,y:40.001,n:[],m:[]};
 (GRID["-75003,40001"]??=[]).push("demo501");
});
await p.locator("#caltabs").getByText("Replay",{exact:true}).click({timeout:3000});
await p.evaluate(()=>{
 const ctx=document.querySelector("#calbody canvas").getContext("2d");
 if(ctx.getImageData(340,128,1,1).data[0]!==70)throw Error("replay roads");
 GRID["-75003,40001"].pop();delete NODES.demo501;delete NODES.end501;
});
await p.locator("#calbody").getByText("Full trail",{exact:true}).click();
assert.equal(await p.evaluate(()=>document.activeElement.textContent),"Full trail");
await p.getByRole('slider',{name:'Recorded moment'}).press('End');
assert.deepEqual(await liveSnapshot(),beforeReplay);
assert.match(await p.locator("#calbody h4").innerText(),/Walking/);
await p.locator("#calx").click();
assert.deepEqual(await liveSnapshot(),beforeReplay);
console.log("Exit replay and retain live map state PASS");
await p.evaluate(()=>{
 const cam=map.getCenter(),zoom=map.getZoom(),rels=JSON.stringify(state.rels),money=state.people[0].money;
 BUILD.on=true;BX.kind="train";BX.mode="track";BX.pins=[[-75,40],[-75,40.01]];buildUI();
 bxAct("keep501");BUILD.on=true;bxAct("resume501");
 if(BX.pins.length!==2||!state.trackDraft501)throw Error("lost train draft");
 bxAct("forget501");bxAct("done");
 document.getElementById("calx").click();
 if(state.speed!==0||state.minutes!==1600||money!==state.people[0].money||map.getCenter().lat!==cam.lat||map.getCenter().lng!==cam.lng||map.getZoom()!==zoom||JSON.stringify(state.rels)!==rels)throw Error("replay mutated town");
 state.replay501={enabled:true,rows:Array.from({length:3000},(_,i)=>[1500,"a"+i,"A","🍃".repeat(85),40,-75,"","a"])};
 Replay501.record();
 if(new TextEncoder().encode(JSON.stringify(state.replay501)).length>256000)throw Error("byte cap")
});
await p.evaluate(()=>{
 const saved=state,vehicles=VEH.splice(0);
 try{
  const h={lat:40,lng:-75},away={lat:41,lng:-74};
  state={minutes:720,mainId:1,people:[{id:1,name:"Sam",home:h,...h},{id:2,name:"Pat",home:away,...away},{id:3,name:"Chris",home:h,...h}],rels:[{a:2,b:1,k:"SIBLING"},{a:1,b:3,k:"FRIEND"}]};
  for(const [icon,origin] of [["bus","A"],["bus","B"],["ferry","P"]])VEH.push({kind:"bus",icon,line:{pts:[[-75,40],[-74,41]],number:1,name:"Shore",origin},cum:[0,100],d:20});
  Replay501.record();
  const ids=state.replay501.rows.map(r=>r[1]);
  if(!ids.includes("bShore@A/1")||!ids.includes("bShore@B/1")||ids.length!==5)throw Error("replay bus identity");
  state.minutes=1550;
  const el=document.createElement("div");Replay501.panel(el);
  for(const [mode,last] of [["kin","Pat"],["family","Chris"],["main","Sam"]]){
   const select=el.querySelector("select");select.value=mode;select.onchange();
   const bar=el.querySelector("input");bar.value=bar.max;bar.oninput();
   if(!el.querySelector("h4").textContent.includes(last))throw Error("replay "+mode);
  }
  state.minutes=1560;
  state.pets=[{id:1,name:"Pip",owner:1,walking:true},{id:2,name:"Pip",owner:1}];
  const walker=state.people[1];
  walker.run499={name:"Dog walking",dogJob:true,index:0,pet:1,stops:[{},{},{}]};
  const last=id=>state.replay501.rows.filter(r=>r[1]===id).at(-1);
  Replay501.record();
  if(last("a1")[3]!=="At home")throw Error("dog left before pickup");
  walker.run499.index=1;state.minutes+=5;Replay501.record();
  if(last("a1")[3]!=="With Pat"||last("a1")[4]!==41||last("a2")[4]!==40||last("p2")[6]!=="Activity · Dog walking")throw Error("wrong walker or pet");
  walker.run499.index=3;state.minutes+=5;Replay501.record();
  if(last("a1")[3]!=="At home"||last("a1")[4]!==40)throw Error("dog stayed after dropoff");
  state.people[0].getaway={id:7,phase:"stay",pets:[2]};state.minutes+=5;Replay501.record();
  if(last("a2")[3]!=="With Sam")throw Error("vacation pet");
  state.people[2].tour={gt:{delay501:20,fs:1605}};state.minutes+=5;Replay501.record();
  if(last("p3")[6]!=="Flight delayed by 20 minutes")throw Error("delay reason");
  state.minutes=1610;Replay501.record();
  if(last("p3")[6].includes("delayed"))throw Error("stale reason");
 }finally{state=saved;VEH.splice(0,VEH.length,...vehicles)}
});
await p.evaluate(async()=>{
 const slot=TownSlots.active,key=TownSlots.key(slot),other=TownSlots.key(2);
 const raw=JSON.stringify({people:[],minutes:25});
 TownSlots.write(raw);await TownSlots.flush();
 async function mustReject(n){try{await TownSlots.install(n,"{}")}catch{return}throw Error("unsafe replacement")}
 await mustReject(slot);
 await TownSlots.install(2,raw);await mustReject(2);
 if(localStorage.getItem(key)!==raw||localStorage.getItem(other)!==raw)throw Error("source changed");
 const competing=JSON.stringify({people:[],minutes:999});
 localStorage.setItem(key,competing);
 let rejected=false;try{TownSlots.write(raw)}catch{rejected=true}
 if(!rejected||localStorage.getItem(key)!==competing)throw Error("overwrote a newer town");
 localStorage.setItem(key,raw);
 const busy=TownSlots.install(3,"x".repeat(1500001));
 localStorage.setItem(TownSlots.key(3),competing);
 await busy.then(()=>{throw Error("competing save lost")},()=>{});
 if(localStorage.getItem(TownSlots.key(3))!==competing)throw Error("large slot race");
});
console.log("Spare slot, occupied slot, concurrent local save and IndexedDB race PASS");
assert.deepEqual(errors,[]);console.log("Paired converter and replay PASS");
}finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exit(1)})
