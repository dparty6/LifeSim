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
const home={lat:40,lng:-75},fixture={trackDraft501:{mode:"track",pins:[[-75,40],[-75,40.01]]},minutes:1600,mainId:1,people:[
 {home,id:1,name:"Sam",lat:40.01,lng:-75.01,money:432,travelPhotos:[{at:1200,label:"Picnic",place:"Park",faces:[{name:"Sam",look:{hairStyle:7,glasses:true}}]}],origin501:"5000000123",bm:9,bd:13,social:27,hygiene:45,venueCounts:{park:5},items:["art:Sun, moon","kite","kite"],xp:{ART:99},garage501:[{model:"SEDAN"}],familyIds:[2],dayPlans:{3:[{s:480,k:"WORK"}]},shift:2},
 {home,id:2,name:"Alex",lat:40,lng:-75,money:100,carOwner:1}],
 pets:[{id:71,name:"Flo",kind:"DOG",owner:1,hunger:.73,paw:{look:{fur:2}}}],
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
let town=fixture;
for(let i=0;i<2;i++){
 const env=convert501(town),a=JSON.parse(env.state);
 assert.equal(a.characters[0].dayPlans[0].day,3);
 assert.equal(a.incidents[0].crew[0].id,1);
 assert.equal(a.calEvents[0].t,2000);
 assert.equal(a.vacations[0].s,3900);
 town=await p.evaluate(env=>CloudMenu.convert(env),env);
 const s=town.people[0];assert.deepEqual(town.trackDraft501,fixture.trackDraft501);
 assert.deepEqual(town.rail.lines.map(({id,pts,stops})=>({id,pts,stops})),fixture.rail.lines.map(({id,pts,stops})=>({id,pts,stops})));
 assert.equal(town.busLines[0].id,"bus-alpha");assert.deepEqual(town.busLines[0].pts,fixture.busLines[0].pts);
 assert.deepEqual(town.busLines[0].stops.map(s=>s.id),["north","south"]);
 assert.equal(town.minutes,1600);assert.equal(s.money,432);
 assert.deepEqual([s.origin501,s.bm,s.bd,s.social,s.hygiene,s.venueCounts.park],["5000000123",9,13,27,45,5]);
 assert.equal(town.importCalls[0].resp[0].rigId,8);
 assert.equal(town.disp.rigs[0].type,"ENGINE");assert.equal(s.lat,40.01);
 assert.equal(s.travelPhotos[0].faces[0].look.hairStyle,7);assert.equal(s.travelPhotos[0].place,"Park");assert.equal(s.xp.ART,99);assert.equal(s.garage501.length,1);assert.deepEqual(s.items,fixture.people[0].items);
 assert.deepEqual(s.familyIds,[2]);assert.equal(town.pets[0].id,71);assert.equal(town.people[1].carOwner,1);
 assert.equal(town.threads[0].log[0].react[2],"Heart");
 assert.deepEqual(town.replay501,fixture.replay501);
 town.disp.calls=town.importCalls;town.importCalls=[]
}
const trip=structuredClone(fixture);
delete trip.disp;
trip.people.forEach(person=>person.tour={stage:"stay",road:true,party:[1,2],animals:[71],base:{x:-75.01,y:40.01,name:"The beach"},leaveAbs:2900,end:3100,dest:"the beach"});
let staying=await p.evaluate(env=>CloudMenu.convert(env),convert501(trip));
for(const person of staying.people){
 assert.deepEqual(person.tour.party,[1,2]);assert.equal(person.tour.stage,"stay");assert.deepEqual(person.tour.animals,[71]);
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
await p.locator("#caltabs").getByText("Replay",{exact:true}).click({timeout:3000});
await p.getByRole('slider',{name:'Recorded moment'}).press('End');
assert.match(await p.locator("#calbody h4").innerText(),/Walking/);
await p.evaluate(()=>{
 const cam=map.getCenter(),money=state.people[0].money;
 BUILD.on=true;BX.kind="train";BX.mode="track";BX.pins=[[-75,40],[-75,40.01]];buildUI();
 bxAct("keep501");BUILD.on=true;bxAct("resume501");
 if(BX.pins.length!==2||!state.trackDraft501)throw Error("lost train draft");
 bxAct("forget501");bxAct("done");
 document.getElementById("calx").click();
 if(state.speed!==0||state.minutes!==1600||money!==state.people[0].money||map.getCenter().lat!==cam.lat)throw Error("replay mutated town");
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
 }finally{state=saved;VEH.splice(0,VEH.length,...vehicles)}
});
assert.deepEqual(errors,[]);console.log("Paired converter and replay PASS");
}finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exit(1)})
