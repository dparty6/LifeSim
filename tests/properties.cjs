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

 assert.deepEqual(errors,[]);console.log("PASS");
}finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exit(1)})
