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
 let tiles=0;const started=Date.now();p.on("response",r=>{if(r.ok()&&r.url().includes("openfreemap.org/")&&/\/planet\/.*\/\d+\/\d+\/\d+/.test(r.url()))tiles++});
 await p.route('**/*',r=>{const u=r.request().url();return u.startsWith('http://127.0.0.1')?r.continue():u.includes('maplibre-gl@')?r.fulfill({path:u.endsWith('.css')?process.env.MAP_CSS||require.resolve('maplibre-gl/dist/maplibre-gl.css'):process.env.MAP_JS||require.resolve('maplibre-gl/dist/maplibre-gl.js'),contentType:u.endsWith('.css')?'text/css':'application/javascript'}):process.env.REAL_MAP&&u.startsWith("https://tiles.openfreemap.org/")?r.continue():u.includes('openfreemap.org/styles')?r.fulfill({json:{version:8,sources:{},layers:[{id:'bg',type:'background',paint:{'background-color':'#e2edd7'}}]}}):r.abort()});
 const url='http://127.0.0.1:'+srv.address().port+'/';
await p.goto(url);
await p.waitForFunction(()=>typeof CloudMenu!=="undefined")
if(process.env.REAL_MAP){await p.waitForFunction(()=>map.isStyleLoaded(),null,{timeout:30000}); console.log("style startup ms",Date.now()-started)}
await p.evaluate(()=>{
 Life.close();SET.mus=SET.snd=false;state.speed=0;
 const main=state.people[0];
 for(let i=1;i<=92;i++){
  const home={lat:main.lat+Math.floor(i/4)*.0003,lng:main.lng};
  const q={...JSON.parse(JSON.stringify(main,saveRep)),id:200+i,home,work:{lat:main.lat,lng:main.lng+.01},name:"Test"+i,lat:home.lat,lng:home.lng,job:"OFFICE",asleep:true,energy:66,mode:"Walk"};
  state.people.push(q);addMarker(q);placeHomeMarker(q);placeWorkMarker(q)
 }
 for(let i=1;i<=92;i++)for(let j=i+1;j<=Math.min(92,i+12);j++)state.rels.push({a:200+i,b:200+j,k:"FRIEND",bond:42});
 for(let i=0;i<18000;i++)state.places.push({name:"Test cafe "+i,x:main.lng+i/1e4,y:main.lat,type:"CAFE",kind:"food",id:"t"+i});
 state.minutes=200;state.speed=1;
 const times=window.times={},calls=window.calls={};
 for(const name of ["save","layoutPeople","topBar","relTick","tick","fxDraw","vehTick","dispTick","dayShade","personTick","needsDrain","carMarker","weatherTick","ensureClockZone","petTick"]){
  const fn=window[name];window[name]=function(...args){const t=performance.now();const out=fn(...args);times[name]=(times[name]||0)+performance.now()-t;calls[name]=(calls[name]||0)+1;return out}
 }
 const prev=maplibregl.Marker.prototype.setLngLat;
 maplibregl.Marker.prototype.setLngLat=function(...args){calls.writes=(calls.writes||0)+1;return prev.apply(this,args)}
 window.dt=[];let prevTime;function frame(t){if(prevTime)dt.push(t-prevTime);prevTime=t;requestAnimationFrame(frame)}requestAnimationFrame(frame);
})
if(process.argv.includes("--day"))await p.evaluate(()=>{state.minutes=530;for(const person of state.people)person.asleep=false});await p.waitForTimeout(5100)
console.log(await p.evaluate(()=>{
 const count=dt.length,per=Object.fromEntries(Object.entries(times).map(([k,v])=>[k,+(v/count).toFixed(2)]));
 const t=performance.now();save();const saveMs=performance.now()-t;
 return {heapMB:performance.memory?.usedJSHeapSize/1e6,per,frames:count,writes:calls.writes,saves:calls.save,saveMs,kb:Math.round(JSON.stringify(state,saveRep).length/1000),p95:dt.sort((a,b)=>a-b)[Math.floor(count*.95)],timed:calls.tick}
}))
await p.evaluate(()=>{
 state.speed=0;
 const test=state.places.at(-1);
 if(placeById(test.id)!==test)throw Error("missing indexed business");
 const point={lng:test.x,lat:test.y},mx=MPD_Y*Math.cos(point.lat*Math.PI/180);
 if(!nearbyPlaces(point.lng,point.lat,700,mx).includes(test))throw Error("nearby");
 for(const radius of [45,700,2500,7000]){
  const filter=q=>distM(point.lng,point.lat,q.x,q.y)<=radius;
  const orig=state.places.filter(filter),index=new Set(nearbyPlaces(point.lng,point.lat,radius,mx).filter(filter));
  if(index.size!==orig.length||orig.some(q=>!index.has(q)))throw Error("search mismatch")
 }
 state.places=state.places.slice(0,-1);if(placeById(test.id))throw Error("deleted place");
 state.places.push(test);if(placeById(test.id)!==test)throw Error("new place");
 for(const fallback of [false,true]){
  if(fallback)test.route=[1,2,3];
  const a=JSON.parse(saveSnapshot()),b=JSON.parse(JSON.stringify(state,saveRep));
  const aPlaces=a.places,bPlaces=b.places;delete a.places;delete b.places;
  if(JSON.stringify(a)!==JSON.stringify(b)||JSON.stringify(aPlaces)!==JSON.stringify(bPlaces))throw Error("save mismatch")
 }
 const o=markers[0],lng=o.p.lng;o.p.lng+=.002;syncPersonMarker(o);if(o.m.getLngLat().lng!==o.p.lng)throw Error("stale marker");
 o.p.lng=lng;syncPersonMarker(o);
 console.log("ok")
})
if(process.env.REAL_MAP){console.log("tile responses",tiles);assert(tiles>0)}
console.log('Large save equality, marker movement, place index PASS')
 assert.deepEqual(errors,[]);console.log("PASS");
}finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exit(1)})
