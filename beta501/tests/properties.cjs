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
await p.evaluate(()=>{
 Life.close();SET.mus=SET.snd=false;state.speed=0;
 const main=state.people[0];
 for(let i=1;i<=1;i++){
  const home={lat:main.lat+Math.floor(i/4)*.0003,lng:main.lng};
  const q={...JSON.parse(JSON.stringify(main,saveRep)),id:200+i,home,work:{lat:main.lat,lng:main.lng+.01},name:"Test"+i,lat:home.lat,lng:home.lng,job:"OFFICE",asleep:true,energy:66,mode:"Walk"};
  state.people.push(q);addMarker(q);placeHomeMarker(q);placeWorkMarker(q)
 }
 main.home={lat:main.lat,lng:main.lng};const guest=state.people[1];
 guest.home={lat:main.lat+.002,lng:main.lng+.003};
 state.pets=[{id:1,kind:"DOG",name:"Pip",owner:guest.id,hunger:1,happy:1,born:0}];
});
const originalView=p.viewportSize();
for(const [width,height] of [[390,844],[844,390],[768,1024],[1024,768]]){
 await p.setViewportSize({width,height});
 await p.evaluate(()=>{
  Life.close();state.speed=0;const c=state.people[0];select(c);CT.min=false;CT.tab="Status";renderCard()
 });
 const result=await p.evaluate(()=>{
  const main=state.people[0],old=state.people,mode=main.mode,age=main.age,fav=main.fav,player=state.mainId,palette=SET.palette;
  const labels=()=>Array.from(document.querySelectorAll(".androidDrop button"),b=>b.textContent);
  const check=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify([a,b]))};
  try{
   let cases=0;
   for(const classic of [false,true])for(const car of [false,true])for(const family of [false,true]){
    SET.palette=classic?"Classic":"Vanilla";state.people=family?[main,{...main,id:922}]:[main];main.age=30;main.mode=car?"Car":"Walk";
    main.fav=car;state.mainId=family?main.id:null;renderCard();
    const section=document.querySelector(".cardTiles .section499");
    section.click();
    check(labels(),["Status","Explore · Pets, trips & more","Personality","Home","Schedule",...(car?["Car"]:[]),...(family?["Relationships"]:[])]);
    section.click();
    check(!!document.querySelector(".cardTiles [aria-label=Quick]"),!classic);
    const actions=document.querySelector(".cardTiles button:last-child");actions.click();
    check(labels(),["Menu size · "+["Compact","Normal","Large","Extra tall"][SET.panel||0],"Watch their day","Locate",following===main?"Stop following":"Follow","Open home",car?"Remove favorite":"Add favorite",family?"Clear main character":"Make main character","Plan trip","Customize","Delete"]);
    const r=document.querySelector(".androidDrop").getBoundingClientRect();
    if(r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1)throw Error("actions outside viewport");
    actions.click();cases++
   }
   return cases
  }finally{SET.palette=palette;state.people=old;state.mainId=player;main.mode=mode;main.age=age;main.fav=fav;renderCard()}
 });
 assert.equal(result,8);
 const actions=p.locator(".cardTiles button:last-child");
 await actions.focus();await p.keyboard.press("Enter");await p.keyboard.press("End");
 assert.equal(await p.evaluate(()=>document.activeElement.textContent),"Delete");
 await p.keyboard.press("Escape");
 assert(await actions.evaluate(e=>e===document.activeElement));
 const handle=p.getByRole("separator",{name:"Resize character details"});
 await handle.focus();await p.keyboard.press("ArrowUp");
 assert(Number(await handle.getAttribute("aria-valuenow"))>=82);
 await p.evaluate(()=>select(null))
}
await p.setViewportSize(originalView);
console.log("32 conditional character menu cases, keyboard focus and resize PASS");
const tap=name=>p.locator('dialog').getByRole('button',{name,exact:true}).click({timeout:4000});
await p.evaluate(()=>{
 Life.close();state.speed=0;
 for(const a of state.people){delete a.getaway;delete a.unitKey;a.homeOwned=false;a.dorm=false;a.prevHome=null;a.money=5000;a.age=30;a.asleep=false;a.lng=a.home.lng;a.lat=a.home.lat}
 state.blocks492=[];Life.apartments(state.people[0])
})
await tap("Build new");await tap("Duplex · $900")
await p.evaluate(()=>Life.apartments(state.people[1],state.blocks492[0]))
await p.locator("dialog button").filter({hasText:"Rent · $180"}).first().click()
await tap("Confirm move · $180")
await p.evaluate(()=>Life.apartments(state.people[1],state.blocks492[0]))
await tap("Design")
await p.getByPlaceholder("Name this version").fill("First place")
await tap("Save current plan")
await tap("Start a draft")
await p.evaluate(()=>{
 const person=state.people[1],key=person.unitKey;
 if(!HBU||hbKey(HBU.p)!=="draft-"+key)throw Error("draft key");
 hbPay(HBU.p,100);hbSave(HBU.p);hbClose();
 if(person.money!==4820||!state.homes["draft-"+key])throw Error("draft isolation");
 Life.apartments(person,state.blocks492[0])
})
await tap("Design")
assert(await p.locator(".plan-pair canvas").count()===2)
await tap("Apply renovation · $0")
await tap("Start a draft")
await p.locator('#hbtop [data-a="done"]').click({timeout:3000})
await tap("Discard draft")
await p.getByLabel("Compare floor plans").selectOption("0")
await tap("Rotate view")
await p.locator(".plan-pair canvas").first().evaluate(c=>{
 const r=c.getBoundingClientRect(),q=hbLayoutOf(state.people[1]).rooms[0];
 const point=new DOMPoint((q.x0+.5)*20,(q.y0+.5)*20).matrixTransform(c.getContext("2d").getTransform());
 c.dispatchEvent(new MouseEvent("click",{clientX:r.left+point.x*r.width/c.width,clientY:r.top+point.y*r.height/c.height}))
})
await tap("Preview restoring room")
await tap("Discard draft")
console.log("Draft isolation, rotated room restoration and comparison PASS")
await p.evaluate(()=>{
 const [a,b]=state.people,u=Life.unitOf(b);
 if(!u||u.deposit!==90||a.money!==4190||b.money!==4820)throw Error("lease");
 const day=u.next;Life.rentDay(day);Life.rentDay(day);
 if(a.money!==4280||b.money!==4730)throw Error("weekly rent");
 b.lat=b.home.lat;b.lng=b.home.lng;state.pets[0].kind="DOG";Life.pawprints(b)
})
await tap("Outings")
await p.evaluate(()=>{state.people[1].asleep=true})
await tap("Vet checkup · $30")
await p.evaluate(()=>{
 const b=state.people[1];if(!b.booking491||b.money!==4730)throw Error("appointment reservation");
 b.asleep=false;state.speed=1;Life.tick();state.speed=0;
 if(!b.run499||b.booking491||b.money!==4700)throw Error("appointment start");
 b.run499.phase="back";Life.move(b,1);b.money+=30;Life.farm(b)
})
await tap("Money");await tap("Equipment · Unlimited")
await tap("Garden");await tap("Greenhouse · $40")
await p.evaluate(()=>{
 const b=state.people[1],f=state.farms490[hbKey(b)];
 if(f.limitEquipment!==5||f.beds.length!==1||b.money!==4730)throw Error("daily budget");
 f.limitEquipment=0;Life.pawprints(b)
})
await tap("Outings");await tap("Short walk")
await p.evaluate(()=>{
 const b=state.people[1];if(!b.run499||!state.pets[0].walking)throw Error("walk");
 b.run499.phase="back";Life.move(b,1);if(b.run499||state.pets[0].walking)throw Error("return");
 Life.farm(b)
})
await tap("Edit yard")
await p.getByLabel("Yard item").selectOption("Path")
await tap("Drag paint")
const yard=p.locator('dialog canvas')
await yard.scrollIntoViewIfNeeded()
const rect=await yard.boundingBox()
await p.mouse.move(rect.x+110,rect.y+14)
await p.mouse.down();await p.mouse.move(rect.x+186,rect.y+14,{steps:6});await p.mouse.up()
const paths=()=>p.evaluate(()=>state.farms490[hbKey(state.people[1])].plot.filter(q=>q[0]==="Path").length)
assert(await paths()>=4)
await tap("Undo");assert.equal(await paths(),0)
await tap("Redo");assert(await paths()>=4)
await tap("Undo")
await tap("Drag paint")
await tap("Expand lot");await tap("Undo")
console.log("Yard paint and history PASS")
await p.getByLabel("Yard item").selectOption("Loading bay")
await p.locator('dialog canvas').click({position:{x:125,y:12},timeout:3000})

await tap("Back")
await p.evaluate(()=>{
 const b=state.people[1],f=state.farms490[hbKey(b)];
 if(!f.plot.some(a=>a[0]==="Loading bay"))throw Error("bay");
 f.stock.Tomatoes=8;state.places.push({type:"CAFE",name:"TestCafe",x:b.lng,y:b.lat,id:"testcafe"})
})
await tap("Routes");await tap("Buy van · $420")
await p.locator('dialog button').filter({hasText:"TestCafe"}).first().click({timeout:3000})
await p.locator("dialog button").filter({hasText:"Start route"}).click({timeout:3000})
await p.evaluate(()=>{const b=state.people[1];if(!b.run499?.paint||b.money!==4309)throw Error("start van");Life.move(b,1);save()})
await p.reload();await p.waitForFunction(()=>typeof CloudMenu!=="undefined")
await p.evaluate(()=>{
 const b=state.people[1];if(!b.run499||!Life.unitOf(b))throw Error("reload route");
 state.minutes+=6;Life.move(b,1);Life.move(b,1);if(b.run499||b.money!==4319)throw Error("delivery "+b.money)
})
console.log("Apartment leases, weekly billing, walk, yard, van reload PASS")
await p.evaluate(()=>{
 const z=state.places.find(q=>q.id==="testcafe")
 if(!z)throw Error("missing shop");
 Life.hours(z)
})
await tap("Custom hours")
await p.locator("dialog input[type=time]").first().fill("18:30")
await p.locator("dialog input[type=time]").last().fill("02:00")
await tap("Save hours")
assert.deepEqual(await p.evaluate(()=>placeHours(placeById('testcafe'))),[18.5,26])
console.log("Custom business hours PASS")
await p.evaluate(()=>Life.apartments(state.people[0],state.blocks492[0]))
await tap("Copy empty floor · $900")
await p.evaluate(()=>{
 const h=state.blocks492[0],u=h.units[2];
 if(h.units.length!==4||u.name!=="201"||hbLoad(u.key).furn.length)throw Error("empty floor");
 Life.apartments(state.people[1],h)
})
await tap("Request repair")
await p.evaluate(()=>{if(!Life.unitOf(state.people[1]).repair)throw Error("repair")})
console.log("Floor copying and repair request PASS")


await p.evaluate(()=>{
 const [a,b]=state.people;Life.close();a.lng=b.lng;a.lat=b.lat;
 if(inHere(b).includes(a))throw Error("uninvited visitor");
 Life.apartments(a,state.blocks492[0])
})
await tap("Ring bell")
await p.evaluate(()=>Life.apartments(state.people[1],state.blocks492[0]))
await p.locator("dialog button").filter({hasText:"Buzz in"}).click({timeout:2500})
await p.evaluate(()=>{
 const [a,b]=state.people;
 if(!inHere(b).includes(a))throw Error("visit");
 state.minutes+=91;Life.move(a,1);
 if(inHere(b).includes(a))throw Error("expired pass");
 delete a.run499;Life.farm(b)
})
await tap("Edit yard")
await p.getByLabel("Yard item").selectOption("Bench")
for(let i=0;i<2;i++)await p.locator("dialog canvas").click({position:{x:218,y:12},timeout:3000})
await tap("Reading outside")
await p.evaluate(()=>{
 const b=state.people[1];if(!b.yard499)throw Error("yard");
 state.minutes+=26;Life.move(b,1);if(b.yard499)throw Error("unfinished yard");
 const [a]=state.people;
 const pt=(lat,lng)=>Number.isFinite(lat+lng)?{lat,lng}:null,num=(x,d=0)=>Number.isFinite(x)?x:d;
 const call={id:893,kind:"ALARM",stage:0,x:b.lng,y:b.lat,start:state.minutes,state:0,work:0,resp:[],firstArrival:-1,aid:{}};
 ensureDisp();restoreCrew(call,{crew:[{id:a.id,service:"FIRE",stage:2,cur:[b.lat,b.lng]}]},state,pt,num,new Set());
 state.importCalls=[call];dispFlush();
 if(a.resp?.r!==call.resp[0])throw Error("crew");
 resumeTour(b,{tour:{la:b.lat,lo:b.lng,st:12,lv:state.minutes+600,rn:"Coast",road:true}},state,pt,num);
 if(!b.tour?.road||!tourStep(b))throw Error("road tour");
 importTownRecords({myspots:[["lake","Test Lake",40,-75]],spots:{"80,-150":{lake:[["Lake",40,-75]]}},town:{towns:[{name:"Oak",res:[b.id]}]},hosp:{p:[{n:"Pat",w:"Cold",a:4,r:65}]}},state,x=>x,pt,num);
 if(state.mySpots[0].x!==-75||state.spots["80,-150"].lake[0][1]!==-75)throw Error("lat/lng");
 save()
})
await p.reload();await p.waitForFunction(()=>typeof CloudMenu!=="undefined"&&state.people[0]?.resp?.r===state.disp.calls.find(c=>c.id===893)?.resp[0])
await p.evaluate(()=>{if(!state.people[0].resp)throw Error("lost call");Life.phone(state.people[1],false,"Town")})
await tap("Hospital records")
await p.getByText(/Pat · Cold/).first().waitFor({timeout:2500})
console.log("Doorbell, guest expiry, yard activity, crew reload, road tour and local records PASS")

await p.evaluate(()=>{
 const pt=(lat,lng)=>Number.isFinite(lat+lng)?{lat,lng}:null;
 const sim={minutes:130,people:[{id:8},{id:9}],pets:[{id:3,owner:9}],retreats:[{id:"web",androidId:"android",lat:40,lng:-74}]};
 const tourPos494={lat:40,lon:-74};
 restoreStays({characters:[{id:8,away:200,tourPos494,connected473:{trip485:{house491:{id:"android"},pets494:[3]}}},{id:9,away:200,tourPos494,connected473:{vacationLeader:8}}]},sim,pt);
 if(sim.people.some(a=>a.getaway?.phase!=="stay"||a.getaway.pets[0]!==3||a.getaway.until!==200))throw Error("group stay");
 const group={minutes:130,people:[{id:8,tour:{stage:"stay",base:{x:-74,y:40},end:1200}},{id:9,home:{lat:40,lng:-75},trip:{home:true}}],pets:sim.pets};
 restoreStays({characters:[{id:8,away:900,connected473:{trip485:{start:80,pets494:[3],Visit0:"park"}}},{id:9,away:900,tourPos494,connected473:{vacationLeader:8}}]},group,pt);
 if(group.people[1].trip||group.people.some(p=>p.tour?.party.length!==2||p.tour?.itinerary.Visit0!=="park"||p.tour?.animals[0]!==3))throw Error("active group import");
 Life.close();
 const [a,b]=state.people;delete b.tour;delete a.resp;
 a.home={...b.home};a.lat=b.lat=b.home.lat;a.lng=b.lng=b.home.lng;
 b.asleep=a.asleep=false;state.pets[0].walking=false;
 Life.pawprints(a)
})
await tap("Dog walking")
await p.locator('dialog button').filter({hasText:"Pip ·"}).click({timeout:3000})
await p.evaluate(()=>{
 const a=state.people[0],cash=a.money;
 if(!a.run499?.dogJob)throw Error("dog job");
 for(let i=0;i<3;i++){Life.move(a,100);state.minutes+=5;Life.move(a,1)}
 Life.move(a,100);if(a.money!==cash+12||a.run499||state.pets[0].walking)throw Error("dog payment")
})
console.log("Owner stay import and dog walking PASS")

await p.evaluate(()=>{
 const a=state.people[0],x=a.lng,y=a.lat;
 const target={x:x+.003,y:y+.002,name:"Bakery"};
 const route=[[x,y],[x,y+.001],[x,y+.002],[x+.001,y+.002],[x+.002,y+.002],[target.x,target.y]];
 addLine(route,1,1,0,false);
 corridorTiles(x,y,target.x,target.y).forEach(k=>TREADY[k]=1);
 a.mode="Car";a.fuel=1;a.run499={farm:"test",index:0,stops:[target],phase:"out",duration:5};
 Life.move(a,.001);
 if(!a.route?.some(k=>Math.abs(nodeAt(k).y-y-.002)<.00001&&Math.abs(nodeAt(k).x-x)<.00001))throw Error("skipped road corner")
})
console.log("Van follows synthetic road bend PASS")

await p.evaluate(()=>{
 const [a,b]=state.people;
 for(const q of [a,b]){
  q.money=1000;q.asleep=false;q.lat=q.home.lat;q.lng=q.home.lng;
  for(const key of ["run499","resp","tour","homeTask","trip","getaway","stay"])delete q[key]
 }
 b.name="Guest";state.disp.calls=[];state.vacs=[];
 state.rels=[{a:a.id,b:b.id,k:"FRIEND",bond:90}];
 state.mySpots=[{name:"Sunset",kind:"beach",x:a.lng+.06,y:a.lat}];
 state.places.push({id:"stop14",name:"Bayside Park",type:"PARK",x:a.lng+.061,y:a.lat});refreshPlaces();
 Life.planTrip(a)
})
await tap("Guest");await tap("Pip");await tap("Split between adults");
await tap("15-minute roadside break");await tap("Daily itinerary")
await p.getByLabel("Visit",{exact:true}).selectOption("stop14",{timeout:2200})
assert(await p.evaluate(()=>{const box=document.querySelector("dialog .life-content");return box.scrollWidth<=box.clientWidth+1}))
await p.evaluate(()=>{state.retreats=[{id:"conflict",owner:state.people[1].id,lat:state.people[1].lat,lng:state.people[1].lng,name:"Lake",plan:{at:state.minutes+60,days:4,ids:[state.people[1].id]}}]})
await tap("15-minute roadside break")
assert(await p.getByRole("button",{name:"Book it",exact:true}).isDisabled())
assert(await p.locator("dialog").getByText("A traveler already has a vacation home stay booked.",{exact:false}).count())
await p.evaluate(()=>{state.retreats=[]})
await tap("15-minute roadside break")
await tap("Book it")
await p.evaluate(()=>Life.planTrip(state.people[0]))
await p.getByText("Packing list · 0/7").click({timeout:3000})
await tap("Chargers")
await p.evaluate(()=>{
 const [a,b]=state.people,v=state.vacs[0];
 if(!v.packing?.Chargers)throw Error("packing list");
 if(!v.rest||v.itinerary.Visit0!=="stop14"||v.companions[0]!==b.id||v.pets[0]!==state.pets[0].id||v.cost!==660||a.money!==1000)throw Error("group quote");
 state.minutes=v.startAbs;vacationTick2();
 if(!a.tour||b.tour?.base.name!=="Sunset"||b.money!==670||a.money!==670||a.tour.groupId!==b.tour.groupId)throw Error("trip departure");
 save()
})
await p.reload();await p.waitForFunction(()=>typeof CloudMenu!=="undefined")
await p.evaluate(()=>{
 const [a,b]=state.people;
 if(!b.tour||b.tour.groupId!==a.tour.groupId)throw Error("trip reload");
 if(Life.plannedPlace(a.tour,state.places,12)?.name!=="Bayside Park")throw Error("planned stop");
 const leg=a.tour.leg;leg.pts=[leg.a,[leg.a[0],leg.b[1]],leg.b];leg.cum=polyLen(leg.pts);a.tour.leg.s=state.minutes-10;a.tour.leg.e=state.minutes+10;
 if(tourLegStep(a)||a.tour.breakUntil!==state.minutes+15)throw Error("rest break");
 a.tour.stage=b.tour.stage="stay";
 a.lat=b.lat=a.tour.base.y;a.lng=b.lng=a.tour.base.x;
 if(!Life.status(a).includes("Guest")||!Life.status(b).includes("Pip"))throw Error("company");
 a.tour.leg=b.tour.leg=null;Life.planTrip(a)
})
await tap("Take group photo")
await p.getByText("Day trips",{exact:true}).click()
await tap("Play with traveling pets")
await p.evaluate(()=>{
 const [a,b]=state.people;
 tourSight(a,a.tour)
 if(a.travelPhotos.length!==2||b.travelPhotos.length!==2||a.tour.side.until!==state.minutes+60)throw Error("excursion");
 state.minutes+=60;tourSight(a,a.tour);
 if(a.tour.side)throw Error("return");
 Life.close()
 for(const q of [a,b])tourEnd(q);
 const n={nid:993,name:"Pat",home:{...a.home},work:{...a.home},lng:a.lng,lat:a.lat,phase:"free",look:a.look};
 state.npcs.push(n);
 const pt=(lat,lng)=>Number.isFinite(lat+lng)?{lat,lng}:null,num=(x,d=0)=>Number.isFinite(x)?x:d;
 const call={id:990,kind:"MEDICAL",x:n.lng,y:n.lat,resp:[],stage:0,firstArrival:-1,start:state.minutes,state:0,work:0,aid:{}};
 restoreCrew(call,{crew:[{id:-1000993,service:"EMS",stage:2,cur:[n.lat,n.lng]}]},state,pt,num,new Set());
 state.importCalls=[call];dispFlush();
 const r=call.resp[0];
 if(!r||pById(r.pid)?.proxy!==n.nid)throw Error("NPC responder");
 const hospital={type:"URGENT",id:"clinic14",name:"Clinic",x:n.lng,y:n.lat};state.places.push(hospital);refreshPlaces();
 const random=Math.random;
 try{Math.random=()=>.25;planAmbulance(call)}finally{Math.random=random}
 if(!r.transfer||state.patients.at(-1).hospital!=="clinic14")throw Error("hospital");
 startBack(call,r);r.transfer.path=[];respStep(call,r,1);
 if(r.transfer.until!==state.minutes+12)throw Error("handover");
 state.minutes+=13;respStep(call,r,1);
 const lookup=vehRoute;
 try{
  vehRoute=()=>null;respStep(call,r,1);
  if(r.stage!==3||r.cx!==hospital.x||!r.retry501)throw Error("missing ambulance return road");
  state.minutes+=3;vehRoute=(x,y,tx,ty)=>[[x,y],[tx,y],[tx,ty]];
  respStep(call,r,1);respStep(call,r,5000);respStep(call,r,1)
 }finally{vehRoute=lookup}
 if(r.stage!==4||pById(r.pid))throw Error("ambulance return")
})
console.log("Group booking, split billing, party reload, NPC responder and ambulance handover PASS")
await p.evaluate(()=>{
 const [a,b]=state.people;
 a.lat=a.home.lat=40.7;a.lng=a.home.lng=-74;
 a.money=5000;state.retreats=[{id:"home15",key:"vac-15",name:"Chicago",lat:41.98,lng:-87.91,owner:a.id}];
 state.places=state.places.filter(q=>q.type!=="AIRPORT");
 state.places.push({id:"ap15",type:"AIRPORT",name:"Airport",x:a.lng,y:a.lat});
 state.vacs=[];state.parties=[];Life.retreats(a)
})
await tap("Stay");await tap("Fly")
await p.locator("dialog button").filter({hasText:"Book flight"}).click({timeout:3000})
await p.evaluate(()=>{
 const a=state.people[0],v=state.retreats[0],plan=v.plan;
 if(!plan.air||plan.cost!==plan.air.ticket||a.money!==5000)throw Error("quote");
 state.speed=1;Life.tick();state.speed=0;
 Life.move(a,1);
 if(!a.getaway?.flying||a.money!==5000-plan.cost)throw Error("departure");
 state.minutes+=plan.air.minutes+1;Life.move(a,1);
 if(mDist(a,v)>20000)throw Error("arrival");
 a.lat=v.lat;a.lng=v.lng;Life.move(a,1);
 if(a.getaway.phase!=="stay")throw Error("check in");
 a.getaway.phase="back";[a.lng,a.lat]=plan.air.to;Life.move(a,1);
 state.minutes+=plan.air.minutes+1;Life.move(a,1);Life.move(a,1);
 if(a.getaway||a.money!==5000-plan.cost)throw Error("return");
 Life.close()
})
console.log("Owner airfare, arrival and return PASS")
await p.evaluate(()=>{
 const [a,b]=state.people;
 b.lat=a.lat;b.lng=a.lng;
 a.age=b.age=30;a.hunger=b.hunger=30;
 Life.farm(a)
})
await tap("Edit yard")
await p.getByLabel("Yard item").selectOption("Grill")
await p.locator("dialog canvas").click({position:{x:189,y:12},timeout:3000})
await p.getByLabel("Yard item").selectOption("Bench")
await p.locator("dialog canvas").click({position:{x:90,y:12},timeout:3000})
await tap("More");await tap("Host cookout");await tap("Guest");const paid=await p.evaluate(()=>[state.people[0].money,state.minutes]);await tap("Buy food and invite")
assert.deepEqual(await p.evaluate(()=>[state.people[0].money,state.parties.at(-1)?.startAbs]),[paid[0]-12,paid[1]+120]);
await p.evaluate(()=>{
 const [a,b]=state.people,pt=state.parties.at(-1);
 if(pt?.activity!=="cookout")throw Error("cookout");
 state.minutes=pt.startAbs+36;partyTick();partyTick();
 if(a.hunger!==85||b.hunger!==85||!b.hg.text.startsWith("Eating"))throw Error("meal");
 state.minutes+=60;partyTick();
 if(!a.hg.text.startsWith("Cleaning"))throw Error("cleanup")
})
console.log("Cookout invite, single meal and cleanup PASS")
await p.evaluate(()=>{
 const [a,b]=state.people;a.money=5000;a.charge=100;state.minutes=5*1440+540;
 Life.phone(a,false,"Transit")
})
await tap("30-day transit pass · $60")
await tap("Track inspection")
await p.evaluate(()=>{
 const [a]=state.people;if(a.money!==4940||a.pass500!==state.minutes+43200)throw Error("pass")
 Life.phone(a,false,"Homes")
})
await tap("Weekend Hunt")
await p.locator("dialog button").filter({hasText:/^Buy$/}).first().click({timeout:2500})
await tap("Host sale");await tap("Withdraw")
await p.evaluate(()=>{
 const [a]=state.people;
 if(a.finds500.length!==1)throw Error("market")
 a.tracks=[{title:"Fixture",recorded:state.minutes,tempo:100,notes:Array(8).fill(0),drums:Array(8).fill(0)}]
 Life.phone(a,false,"Music")
})
await tap("LifeSim FM");await tap("Fixture")
await p.evaluate(()=>{
 const [a]=state.people;const balance=a.money;
 state.minutes=state.radio500[0].at+61;state.speed=1;Life.tick();Life.tick();state.speed=0
 if(a.money!==balance+5)throw Error("show income")
 Life.retreats(a)
})
await tap("Assign rooms")
await p.locator("dialog button").filter({hasText:/Room 1 · Bed|Room .* · Bed/}).first().click({timeout:3000})
await tap("Back")
await tap("Guest stays");await tap("Accept guest stay")
await p.evaluate(()=>{
 const [a,b]=state.people,balance=a.money;
 state.minutes=state.retreats[0].rentals[0].end;state.speed=1;Life.tick();Life.tick();state.speed=0
 if(a.money!==balance+85)throw Error("rental income");
 Life.chat(a,Life.thread([a.id,b.id]))
})
await tap("More");await tap("Texting style");await tap("Dry humor");await tap("Classic");await tap("Back")
await p.locator("dialog textarea").fill("sup")
await tap("Send")
await p.evaluate(()=>{
 const t=state.threads.find(t=>t.pending);
 state.minutes+=10;state.speed=1;Life.tick();state.speed=0
 if(!/Still here|rare sighting/.test(t.log.at(-1).text))throw Error("style")
})
console.log("Pass, inspection, resale, radio, rental payments and texting style PASS")
await p.evaluate(()=>{
 const [a,b]=state.people;
 state.places.push({id:"test500",x:a.lng,y:a.lat,type:"PARK",name:"Neighborhood Park"});refreshPlaces();
 state.neighborhoods=[{name:"District",county:"County",rep:55,res:[a.id,b.id],news:[]}];
 Life.phone(a,false,"Town")
})
await tap("Plan neighborhood event");await tap("Neighborhood Park")
await p.evaluate(()=>{
 const t=state.neighborhoods[0];state.speed=1;state.minutes=t.start;Life.tick();state.minutes+=125;Life.tick();state.speed=0;
 if(t.rep<=55||!t.done)throw Error("attendance")
})
console.log("Neighborhood attendance and reputation PASS")
await p.evaluate(()=>{
 const [a,b]=state.people;state.speed=0;
 const tag=(q,lat,name)=>{
  q.home={lat,lng:-76};
  REG[regCell(lat,-76)]={levels:[{l:6,n:"River"},{l:8,n:name}]};REGV++
 };
 tag(a,39.4,"Seaside");tag(b,39.2,"Bay");
 Life.phone(a,false,"Town");
 const residents=n=>state.neighborhoods.find(t=>t.name===n)?.res||[];
 if(!residents("Seaside").includes(a.id)||residents("Bay").includes(a.id))throw Error("membership");
 tag(a,39.2,"Bay");Life.phone(a,false,"Town");Life.phone(a,false,"Town");
 if(residents("Seaside").includes(a.id)||residents("Bay").filter(id=>id===a.id).length!==1)throw Error("move");
 const newcomer={...b,id:918272,name:"River",home:null};
 state.people.push(newcomer);
 Life.phone(a,false,"Town");
 if(residents("Bay").includes(newcomer.id))throw Error("unplaced resident");
 tag(newcomer,39.6,"Harbor");Life.phone(a,false,"Town");
 if(!residents("Harbor").includes(newcomer.id))throw Error("new home");
 state.people=state.people.filter(q=>q!==newcomer);Life.phone(a,false,"Town");
 if(residents("Harbor").includes(newcomer.id))throw Error("old membership");
 const t=Life.thread([a.id,b.id]);t.log=[{at:state.minutes,text:"Hello",by:b.id,react:{},seen:{}}];t.unread=[a.id];
 Life.chat(a,t);
 if(t.unread.includes(a.id)||!t.log[0].seen[a.id])throw Error("read mark");
 const bubble=document.querySelector("dialog .thread [role=button]");bubble.focus()
});
await p.keyboard.press("Space");
assert.equal(await p.evaluate(()=>document.activeElement.textContent),"Reply");
for(let n=0;n<5;n++)await p.keyboard.press("Tab");
assert.equal(await p.evaluate(()=>document.activeElement.textContent),"Care");
await p.keyboard.press("Enter");
assert(await p.evaluate(()=>document.activeElement.getAttribute("aria-label")?.includes("React or reply")));
await p.evaluate(()=>{
 const a=state.people[0],t=state.threads.find(x=>x.log[0]?.text==="Hello");
 if(t.log[0].react[a.id]!=="Care")throw Error("keyboard reaction");
 if(!document.querySelector("dialog").getAttribute("aria-label"))throw Error("unnamed dialog");
});
await tap("More");await tap("Texting style");await p.evaluate(()=>Object.defineProperty(window,"LanguageModel",{value:undefined,configurable:true}));await tap("Automatic");
assert.match(await p.locator("dialog [role=status]").innerText(),/Classic offline/);
await p.evaluate(()=>{
 const before=state.minutes;
 for(const [z,h,season,w,expected] of [
  [16,12,0,"CLEAR",[1,3,4,5]],[15,23,1,"CLEAR",[0,2,3]],[16,23,1,"RAIN",[0,3,5]],
  [14,12,3,"SNOW",[3]],[13,12,2,"CLEAR",[3,4]],[12,12,1,"CLEAR",[]]
 ]){
  const f=Nature501.visible(z,h>=22||h<6,h,season,w);
  if(f.join()!==f.map((_,i)=>expected.includes(i)).join())throw Error("season "+season)
 }
 const cv=document.createElement("canvas");cv.width=300;cv.height=180;
 const c=cv.getContext("2d"),pos={x:150,y:90,len:60,angle:.45},sites={road:pos,deer:pos,grove:pos,shore:pos,lake:pos};
 for(let i=0;i<6;i++){
  c.clearRect(0,0,300,180);
  Nature501.paint(c,300,180,Array.from({length:6},(_,j)=>j===i),sites,i===4?8:3,2,false);
  if(!c.getImageData(0,0,300,180).data.some(v=>v))throw Error("invisible effect "+i);
 }
 if(state.minutes!==before)throw Error("changed clock")
});
console.log("Nature visibility and six map effects PASS");
const checks=await p.evaluate(()=>{
 const test=Life.page("Theme test"),chosen=Life.btn(test,"Chosen",()=>{},true),normal=Life.btn(test,"Normal",()=>{},false);
 const lum=s=>s.match(/[0-9.]+/g).slice(0,3).map(n=>+n/255).reduce((a,n,i)=>a+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4),0);
 const off=Life.btn(test,"Disabled",()=>{},true);off.disabled=true;
 const results=[];
 for(const name of ["Vanilla","Midnight","Strawberry","Lavender","Ocean","Forest","Sunset","Classic"])for(const mode of ["light","dark","black"]){
  SET.theme=mode;SET.palette=name;applyTheme();const s=getComputedStyle(chosen);
  if(getComputedStyle(off).backgroundColor===s.backgroundColor||getComputedStyle(off).cursor!=="not-allowed")throw Error("disabled "+name+" "+mode);
  const pair=[lum(s.color),lum(s.backgroundColor)].sort((a,b)=>a-b);
  if((pair[1]+.05)/(pair[0]+.05)<4.5||s.backgroundColor===getComputedStyle(normal).backgroundColor)results.push([name,mode,s.color,s.backgroundColor]);
 }
 return results
});
assert.deepEqual(checks,[]);
for(const [width,height] of [[360,800],[800,360],[768,1024],[1024,768]]){
 await p.setViewportSize({width,height});
 await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
 await p.evaluate(()=>{
  const t=state.threads.find(x=>x.log[0]?.text==="Hello");Life.chat(state.people[0],t);
  const dialog=document.querySelector("dialog");dialog.querySelectorAll("button,textarea,small").forEach(x=>x.style.fontSize="22px");
  const r=dialog.getBoundingClientRect();if(r.top< -1||r.bottom>innerHeight+1||r.left< -1||r.right>innerWidth+1)throw Error("large type dialog bounds "+innerWidth);
  const area=dialog.querySelector("textarea");area.focus();area.scrollIntoView({block:"nearest"});
  const box=area.getBoundingClientRect();if(box.top<0||box.bottom>innerHeight)throw Error("composer bounds "+innerWidth);
 })
}
console.log("Neighborhood moves, read status, keyboard reaction, offline fallback, 24 color combinations and four large text layouts PASS");
 await p.evaluate(()=>{
  const a=state.people[0],key="test-paid",draft="draft-"+key;
  a.unitKey=key;a.money=200;state.set.freeBuild=false;
  const h={name:"Bay",owner:a.id,id:"bay",lat:40,lng:-75,units:[{key,name:"Suite",floor:1}]};
  state.blocks492=[h];state.homes[key]=hbToJson(hbStarter());
  state.homes[draft]=structuredClone(state.homes[key]);
  state.homes[draft].i.push({t:"nightstand",x:9,y:7,u:888,r:0});
  Life.apartments(a,h)
 });
 await tap("Design");
 await p.evaluate(()=>{
  const button=Array.from(document.querySelectorAll("dialog button")).find(b=>b.textContent.includes("Apply renovation"));
  if(!button||button.disabled||!button.textContent.includes("$40"))throw Error("price "+button?.textContent);
  button.click();button.click();
  if(state.people[0].money!==160||state.homes["draft-test-paid"]||!state.homes["test-paid"].i.some(i=>i.u===888))throw Error("paid twice or missing furniture");
 });
 console.log("Paid apartment renovation and double click PASS");
 assert.deepEqual(errors,[]);console.log("PASS");
}finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exit(1)})
