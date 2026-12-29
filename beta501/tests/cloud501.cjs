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
p.setDefaultTimeout(5000);
const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"GET,POST,OPTIONS"};
await p.route('https://www.gstatic.com/firebasejs/**',r=>r.fulfill({headers,contentType:"application/javascript",body:r.request().url().endsWith("firebase-app.js")?"export function initializeApp(){}":`
 export function initializeAuth(){return {authStateReady:async()=>{},currentUser:{uid:"fictional",email:"test@example.invalid",getIdToken:async()=>{if(window.expired)throw Error("Session expired");return "fictional"}}}}
 export function onAuthStateChanged(){}
`}));
let attempts=0,offline=false,interrupt=false,revision="A";
await p.route("https://firestore.googleapis.com/**",r=>{
 const req=r.request();
 if(req.method()==="OPTIONS")return r.fulfill({headers,status:204});
 if(offline)return r.abort();
 if(req.method()==="POST"){
  attempts++;
  if(interrupt)return r.abort();
  const last=req.postDataJSON().writes.at(-1);
  assert(last.update.name.endsWith("/slots/w2"));assert.deepEqual(last.currentDocument,{exists:false});
  return r.fulfill({headers,json:{writeResults:[{updateTime:"C"}]}})
 }
 if(req.url().endsWith("/w1"))return r.fulfill({headers,json:{updateTime:revision,fields:{n:{integerValue:"1"}}}});
 return r.fulfill({headers,status:404,json:{}})
});
p.on("dialog",d=>d.accept());
await p.goto(url+"?cloud=1");
const button=name=>p.getByRole("button",{name,exact:true}).first();
await button("Back up here").waitFor();
const before=await p.evaluate(()=>{state.speed=0;return JSON.stringify(state.people.map(p=>[p.id,p.money]))});
for(const step of ["expired","offline","interrupted"]){
 offline=step==="offline";interrupt=step==="interrupted";
 await p.evaluate(e=>window.expired=e,step==="expired");
 await button("Back up here").click();
 await p.getByText(/Couldn’t finish/).first().waitFor();
 assert.equal(await p.evaluate(()=>JSON.stringify(state.people.map(p=>[p.id,p.money]))),before)
}
assert.equal(attempts,1);interrupt=false;revision="B";
await p.evaluate(()=>{
 state.syncId500="fixture";
 localStorage.setItem("life-preview501-auto-"+SLOT,JSON.stringify({uid:"fictional",town:"fixture",at:1,key:"w1",revision:"A"}));
 Object.defineProperty(document,"hidden",{configurable:true,value:true});
 document.dispatchEvent(new Event("visibilitychange"))
});
await p.waitForFunction(()=>localStorage.getItem("life-preview501-auto-"+SLOT+"-conflict"));
assert.equal(attempts,1);
await p.evaluate(()=>CloudMenu.open());
await button("Back up as a separate copy").click();
await p.waitForFunction(()=>!localStorage.getItem("life-preview501-auto-"+SLOT+"-conflict"));
assert.equal(attempts,2);assert.deepEqual(errors,[]);console.log("Offline, expired sign-in, interrupted backup, revision conflict and separate copy PASS");
}finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exit(1)})
