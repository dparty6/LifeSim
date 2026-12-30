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
await p.evaluate(()=>{Life.close();state.speed=0;state.people[0].home={lng:-75,lat:40}});
for(const [width,height,keyboard] of [[390,844,335],[844,390,158],[768,1024,390],[1024,768,320]]){
 await p.setViewportSize({width,height});
 for(const covered of [0,keyboard]){
  await p.evaluate(async ({height,covered})=>{
   const top=covered?12:0,bottom=height-covered;
   Object.defineProperty(visualViewport,"height",{configurable:true,value:bottom-top});
   Object.defineProperty(visualViewport,"offsetTop",{configurable:true,value:top});
   visualViewport.dispatchEvent(new Event("resize"));
   const wait=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
   function inside(el,label){
    const r=el.getBoundingClientRect();
    if(r.height<1||r.top<top-1||r.bottom>bottom+1||r.left< -1||r.right>innerWidth+1)throw Error(label+" "+[innerWidth,height,covered,top,bottom,r.top,r.bottom,r.left,r.right])
   }
   const resident=state.people[0];
   openHomeBuild(resident);await wait();
   inside(document.querySelector("#hbctl"),"build toolbar");
   const tools=document.querySelectorAll("#hbctl button");
   if(!tools.length)throw Error("no builder controls");
   for(const button of [tools[0],tools[tools.length-1]]){
    button.focus();button.scrollIntoView({block:"nearest",inline:"nearest"});inside(button,"builder "+button.textContent)
   }
   hbClose();
   Life.farm(resident);
   const edit=[...document.querySelectorAll("dialog button")].find(b=>b.textContent==="Edit yard");
   edit.click();await wait();
   inside(document.querySelector("dialog"),"yard dialog");
   const buttons=document.querySelectorAll(".yard-tools501 button,.yard-tools501 select");
   if(buttons.length<3)throw Error("missing yard tools");
   for(const b of buttons){
    if(b.hidden||getComputedStyle(b).display==='none')continue;
    b.focus();b.scrollIntoView({block:"nearest",inline:"nearest"});inside(b,"yard "+b.textContent.slice(0,15))
   }
   const region=document.querySelector(".yard-window");
   const pick=document.querySelector(".yard-tools501 select");
   pick.value="Path";pick.dispatchEvent(new Event("change"));region.focus();
   const key=k=>region.dispatchEvent(new KeyboardEvent("keydown",{key:k,bubbles:true,cancelable:true}));
   for(let n=0;n<20;n++)key("ArrowRight");key("Enter");key("Enter");
   const status=()=>document.querySelector("dialog [role=status]").textContent;
   if(!status().includes("Move Path"))throw Error("select path "+status());
   key("ArrowRight");key("Enter");key("Enter");
   if(!status().includes("Move Path")||!status().includes("column 22"))throw Error("move path "+status());
   key("Escape");
   for(let i=0;i<2;i++)[...buttons].find(x=>x.textContent==="Undo").click();
   pick.value="Grill";pick.dispatchEvent(new Event("change"));
   for(let n=0;n<20;n++)key("ArrowRight");key("Enter");
   resident.yard499={name:"Grill",x:14,y:-6,end:state.minutes+25};
   key("ArrowRight");
   if(!region.querySelector("canvas").getAttribute("aria-label").includes("Grilling dinner"))throw Error("yard resident");
   delete resident.yard499;
   [...buttons].find(x=>x.textContent==="Undo").click();
   Life.close()
  },{height,covered});
 }
}
await p.evaluate(()=>{
 delete visualViewport.height;delete visualViewport.offsetTop;visualViewport.dispatchEvent(new Event("resize"));
 const c=state.people[0];Object.assign(c,{age:31,hunger:37.9,energy:64,fun:82,health:48,social:67,hygiene:90});
 select(c);CT.min=false;CT.tab="Status";
 for(const wash of [false,true])for(const theme of ["light","dark"])for(const palette of ["Classic","Ocean"]){
  Object.assign(SET,{wash,theme,palette});applyTheme();renderCard();
  const rows=[...document.querySelectorAll("#card .need[data-need]")];
  if(rows.length!==(wash?6:5))throw Error("conditional needs "+rows.length);
  for(const [i,r] of rows.entries()){
   const label=["Hunger","Energy","Fun","Health","Social","Hygiene"][i],v=c[label.toLowerCase()];
   const fill=r.querySelector("b"),color=getComputedStyle(fill).backgroundColor;
   if(r.dataset.need!==label||r.querySelector("em").textContent!==Math.floor(v)+"%"||Math.abs(parseFloat(fill.style.width)-v)>.01)throw Error("meter "+label);
   if(i===0&&palette==="Ocean"&&color!==(theme==="light"?"rgb(222, 96, 78)":"rgb(255, 148, 123)"))throw Error("hunger "+color)
  }
 }
});
await p.evaluate(()=>{
 const c=state.people[0];
 state.pets=[{name:"Pip",owner:c.id,id:5},{name:"Kit",owner:c.id,id:6}];
 c.getaway={id:"cottage",phase:"stay",pets:[5],party:[c.id]};
 CT.tab="Explore";renderCard();
 const b=document.querySelector("#cbody");
 if(!b.textContent.includes("Free home care · Kit")||!b.textContent.includes("Traveling pets · Pip"))throw Error("travel pets");
 for(const title of ["LifeSim FM","Neighborhood","Weekend Hunt"]){
  const btn=[...b.querySelectorAll("button")].find(x=>x.textContent===title);
  btn.click();if(!document.querySelector("dialog[open]"))throw Error(title);
  Life.close()
 }
});
await p.evaluate(()=>{
 const positions=(south,bearing,t)=>{
  const c=document.createElement("canvas").getContext("2d"),points=[];
  c.moveTo=(x,y)=>points.push(new DOMPoint(x,y).matrixTransform(c.getTransform()));
  Nature501.paint(c,400,400,[false,false,false,false,true,false],{},t,1,south,t,bearing);
  if(points.length!==18)throw Error("flock");
  return points[8]
 };
 if(positions(true,0,2).y>=positions(true,0,8).y||positions(false,0,2).y<=positions(false,0,8).y||positions(true,90,2).x>=positions(true,90,8).x)throw Error("migration");
});
console.log("Migration direction, camera rotation and keyboard yard edits PASS");
assert.deepEqual(errors,[]);
console.log("Explore shortcuts and pet care split PASS");
console.log("Character panel conditional needs, labels, values and day/night colors PASS");
console.log("8 keyboard and orientation cases, home and yard tool reachability PASS");
}finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exit(1)})
