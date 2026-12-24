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
 const p=await browser.newPage({viewport:{width:390,height:844}});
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
await p.evaluate(()=>{
 const [a,b]=state.people,v=state.vacs[0];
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
 a.tour.leg.sf=1;a.tour.leg.s=state.minutes-10;a.tour.leg.e=state.minutes+10;
 if(tourLegStep(a)||a.tour.breakUntil!==state.minutes+15)throw Error("rest break");
 a.tour.stage=b.tour.stage="stay";
 a.lat=b.lat=a.tour.base.y;a.lng=b.lng=a.tour.base.x;
 if(!Life.status(a).includes("Guest")||!Life.status(b).includes("Pip"))throw Error("company");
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
 state.minutes+=13;respStep(call,r,1);respStep(call,r,5000);
 if(r.stage!==4||pById(r.pid))throw Error("ambulance return")
})
console.log("Group booking, split billing, party reload, NPC responder and ambulance handover PASS")
 assert.deepEqual(errors,[]);console.log("PASS");
}finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exit(1)})
