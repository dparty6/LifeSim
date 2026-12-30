// Web additions use the existing simulation clock, people IDs and save slots.
const Life = (() => {
"use strict";
const $ = id => document.getElementById(id);
const colors = {
 Vanilla:["fff9eb","12685e","192d45","8de4cf"], Midnight:["eef6ff","285380","132941","a2ebc7"],
 Strawberry:["fff3f0","a02e51","391e2c","ffb0bd"], Lavender:["f8f4ff","69439c","2a2141","cfbaff"],
 Ocean:["edfaff","006779","102e40","85e0ed"], Forest:["f3f8e9","41642f","1b332a","bdde98"],
 Sunset:["fff3e5","9b421f","3a2330","ffbd8e"], Classic:null
};
function theme(){
 const name=Object.hasOwn(colors,SET.palette)?SET.palette:"Vanilla",c=colors[name];
 const dark=document.body.className!=="th-light",s=document.body.style;
 document.body.dataset.palette=name;
 for(const k of ["--ink","--accent","--bg","--onacc"])s.removeProperty(k);
 if(!c)return;
 s.setProperty("--bg",SET.theme==="black"?"#000":"#"+c[dark?2:0]);
 s.setProperty("--accent","#"+c[dark?3:1]);
 s.setProperty("--ink",dark?"#fffaf0":"#15253a");
 s.setProperty("--onacc",dark?"#112237":"#fff");
}
function settings(body,tab){
 if(tab==="Display"){
  let row=el("div","life-row");
  for(const name in colors)btn(row,name,()=>{SET.palette=name;save();applyTheme();renderSettings()},name===(SET.palette||"Vanilla"));
  body.prepend(el("h4","","Menu colors"),row);
 }
 if(tab==="Saves"){
  body.prepend(el("small","","LifeSim · Beta 0.501 · Web revision 26"));
  let row=el("div","life-row");
  btn(row,"Cloud saves & Android import",()=>{ $("setwrap").style.display="none";CloudMenu.open() });
  body.prepend(el("h4","","Sync & transfer"),row);
 }
}
function el(tag,cls="",text){
 const e=document.createElement(tag);if(cls)e.className=cls;
 if(text!=null)e.textContent=text;return e;
}
function btn(parent,label,run,on=false){
 const b=el("button",on?"primary":"",label);if(arguments.length>=4&&typeof arguments[3]==="boolean")b.setAttribute("aria-pressed",String(on));b.type="button";b.onclick=run;parent.append(b);return b;
}
const dialog=el("dialog","life-box");
if(window.visualViewport){
 const fitKeyboard=()=>{
  const v=window.visualViewport;
  document.documentElement.style.setProperty("--builderHeight",v.height+"px");
  document.documentElement.style.setProperty("--builderTop",v.offsetTop+"px");
  dialog.style.setProperty("--visibleHeight",Math.max(160,v.height-12)+"px");
  dialog.style.setProperty("--visualTop",v.offsetTop+v.height/2+"px");
 };
 visualViewport.addEventListener("resize",fitKeyboard);
 visualViewport.addEventListener("scroll",fitKeyboard);
 fitKeyboard();
}
document.body.append(dialog);
let live=null,activityRefresh=null;
function close(){live=null;dialog.close()}
dialog.addEventListener("close",()=>{if(!dialog.open)live=null});
function page(title,back){
 dialog.classList.remove("phone499");
 live=null;activityRefresh=null;
 const header=el("header"),body=el("div","life-content");
 if(back)btn(header,"Back",back);
 header.append(el("strong","",title));btn(header,"Done",close);
 dialog.setAttribute("aria-label",title);dialog.replaceChildren(header,body);
 if(!dialog.open)dialog.showModal();else header.querySelector("button")?.focus({preventScroll:true});
 body.scrollTop=0;
 return body;
}
function list(title,items,render,back,owner){
 const body=owner?phoneScreen(owner,title,back):page(title,back),input=el("input"),box=el("div","life-content");
 input.placeholder="Search by name";input.setAttribute("aria-label",input.placeholder);
 function draw(){
  box.replaceChildren();const q=input.value.toLowerCase();
  items.filter(p=>p.name.toLowerCase().includes(q)).forEach(p=>render(box,p));
  if(!box.childElementCount)box.append(el("p","","No matches."));
 }
 input.oninput=draw;body.append(input,box);draw();return body;
}
function portrait(p){const f=faceCanvas(p.look,72);f.style.cssText="width:34px;height:34px;vertical-align:middle;margin-right:6px";return f}
function focus(p){
 close();select(p);map.flyTo({center:[p.lng,p.lat],zoom:Math.max(map.getZoom(),16.5),duration:850});
}
function people(){list("People",state.people,(box,p)=>{
 const b=btn(box,p.name+(p.id===state.mainId?" · Main":""),()=>focus(p));b.prepend(portrait(p));
 b.append(el("small","", " · "+statusText(p)));
})}
function main(p){
 state.mainId=state.mainId===p.id?null:p.id;
 buildChips();renderCard();save();
}
// CharacterCard, Quick and PlayHud use the same need names and shortcuts.
const needs={Hunger:["Eat","Order food"],Energy:["Sleep","Relax"],Fun:["Play games","Watch TV","Relax"],Health:["Relax","Sleep","Eat"],Social:["Messages","Calls"],Hygiene:["Shower","Bath","Brush teeth","Wash hands"]};
const actionsAll=[...new Set(["Go home","Do laundry",...Object.values(needs).flat()])];
const meterValue=(p,label)=>p[label.toLowerCase()]??(label==="Social"?80:label==="Hygiene"?90:100);
const unreadFor=p=>(state.threads||[]).filter(t=>t.ids.includes(p.id)&&!t.mute?.includes(p.id)&&t.unread?.includes(p.id)).length;
function tile(parent,name,icon,click,count=0){
 const x=btn(parent,name,click);x.className="androidTile";x.setAttribute("aria-label",name);
 x.insertAdjacentHTML("afterbegin",iconSvg(icon,32));
 if(count)x.append(el("span","count499",count>99?"99+":String(count)));
 return x;
}
let pop;
function closePop(){if(pop){pop.owner.setAttribute("aria-expanded","false");pop.remove();pop=null}}
document.addEventListener("pointerdown",e=>{if(pop&&!pop.contains(e.target)&&!pop.owner.contains(e.target))closePop()},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&pop){pop.owner.focus();closePop()}});
window.addEventListener("resize",closePop);
function dropdown(owner,rows){
 if(pop?.owner===owner){closePop();return}
 closePop();pop=el("div","androidDrop");pop.owner=owner;owner.setAttribute("aria-expanded","true");
 pop.setAttribute("role","group");pop.setAttribute("aria-label",owner.getAttribute("aria-label")||owner.textContent.replace("▾","").trim());
 pop.onkeydown=e=>{
  const items=Array.from(pop.children),idx=items.indexOf(document.activeElement);
  const next={ArrowDown:(idx+1)%items.length,ArrowUp:(idx+items.length-1)%items.length,Home:0,End:items.length-1}[e.key];
  if(Number.isInteger(next)){e.preventDefault();items[next].focus()}
  else if(e.key==="Tab"&&((e.shiftKey&&idx===0)||(!e.shiftKey&&idx===items.length-1))){owner.focus();closePop()}
 };
 document.body.append(pop);
 for(const [label,fn,on] of rows){
  const item=btn(pop,label,()=>{
   const selector=owner.closest(".cardTiles")?(owner.classList.contains("section499")?".cardTiles .section499":".cardTiles button:last-child"):owner.id?"#"+owner.id:null;
   closePop();fn();
   if(document.activeElement===document.body)(owner.isConnected?owner:selector?document.querySelector(selector):null)?.focus({preventScroll:true})
  },on);if(label==="Delete")item.classList.add("danger");
 }
 const r=owner.getBoundingClientRect(),h=pop.offsetHeight;
 pop.style.left=Math.max(6,Math.min(r.left,innerWidth-pop.offsetWidth-6))+"px";
 pop.style.top=Math.max(6,Math.min(innerHeight-h-6,r.bottom+h+8>innerHeight?r.top-h-4:r.bottom+4))+"px";
 pop.firstChild?.focus({preventScroll:true});
}
let expandedMain=null;
function hud(){
 const p=personById(state.mainId),box=$("mainHUD");
 if(!box)return;
 if(!p){box.style.display="none";box.replaceChildren();delete box.dataset.id;return}
 const full=expandedMain===p,signature=[p.id,full,unreadFor(p),SET.wash,SET.palette].join("/");
 box.style.display="flex";
 if(box.dataset.id!==signature){
  box.dataset.id=signature;box.replaceChildren();
  const row=btn(box,"",()=>{expandedMain=full?null:p;hud()});row.className="hudHead";
  const label=el("div");label.append(el("strong"),el("small"));row.append(portrait(p),label,el("span","",full?"Hide":"More"));
  if(full){
   box.append(el("div","",null));box.lastChild.id="hudMood";
   const next=btn(box,"",()=>openCharCal(p));next.id="hudNext";
   const bars=el("div","hudNeeds");box.append(bars);
   for(const k of ["Hunger","Energy","Fun","Social",...(SET.wash===false?[]:["Hygiene"])]){
    const button=btn(bars,k,()=>quick(p,k));const track=el("i");track.append(el("b"));button.append(track);button.dataset.need=k;
   }
   const grid=el("div","hudTiles");box.append(grid);
   tile(grid,"Phone","phone",()=>phone(p,true),unreadFor(p));
   tile(grid,"Actions","shoe",()=>liveActions(p));
   tile(grid,"Schedule","calendar",()=>openCharCal(p));
  }
 }
 box.querySelector("strong").textContent=p.name+" · "+money(p.money);
 box.querySelector("small").textContent=statusText(p);
 if(full){
  $("hudMood").textContent="Mood "+Math.floor(100*moodOf(p))+"% · "+(p.manual?"Manual":"Following schedule");
  const now=localAt(p.lat,p.lng,p),day=Math.floor(now/1440);
  const plan=itemsForDay(p,day).find(i=>i.s>now%1440)||itemsForDay(p,day+1)[0];
  $("hudNext").hidden=!plan;
  if(plan)$("hudNext").textContent="Up next · "+clockText(plan.s)+" · "+itemTitle(plan);
  for(const x of box.querySelectorAll("[data-need]")){
   const v=meterValue(p,x.dataset.need);x.querySelector("b").style.width=v+"%";x.classList.toggle("low",v<22);
  }
 }
}
function liveActions(p){
 const b=page(p.name);b.append(el("small","","Travel by"));
 const row=el("div","life-row");b.append(row);
 for(const m of MODES)btn(row,m,()=>{p.mode=m;p.route=null;save();liveActions(p)},p.mode===m);
 if(p.age>=5&&p.age<=17){
  const times=School501.schedule(p);if(times)b.append(el("small","",times));
  const bus=row.appendChild(el("button","ob",p.schoolBus501===false?"School bus off":"School bus on"));
  bus.setAttribute("aria-pressed",p.schoolBus501!==false);
  bus.onclick=()=>{p.schoolBus501=p.schoolBus501===false;School501.refresh();save();liveActions(p)};
 }
 b.append(el("small","","Choose an activity or plan a trip."));
 const grid=el("div","life-row");b.append(grid);
 for(const [name,action] of [["Schedule",()=>openRoutine(p)],["Plan trip",()=>planTrip(p)],["Plan an outing",()=>soloDlg(p)]])btn(grid,name,()=>{close();action()});
 b.append(el("small","","At home"));
 const actions=el("div","life-row");b.append(actions);
 for(const label of validActions())btn(actions,label,()=>doAction(p,label));
}
const validActions=()=>actionsAll.filter(x=>SET.wash!==false||!needs.Hygiene.includes(x));
function doAction(p,name){
 if(["Order food","Messages","Calls"].includes(name))return phone(p,false,name==="Order food"?"Order":name);
 close();task(p,name)
}
function quick(p,key="Quick",edit=false){
 const all=validActions(),pins=(p.quickPins||[]).filter(n=>all.includes(n)).slice(0,4);
 const b=page(edit?"Pin up to four actions":p.name+" · "+key,edit?()=>quick(p,key):null);
 if(edit){
  b.append(el("small","","Saved for "+p.name+". Tap again to unpin."));
  const row=el("div","life-row");b.append(row);
  for(const name of all)btn(row,name,()=>{
   p.quickPins=pins.includes(name)?pins.filter(k=>k!==name):pins.concat(name);save();quick(p,key,true)
  },pins.includes(name)).disabled=!pins.includes(name)&&pins.length>=4;
  dialog.querySelector("header button:last-child").onclick=()=>quick(p,key);return
 }
 const lowest=Object.keys(needs).filter(n=>n!=="Hygiene"||SET.wash!==false).sort((a,b)=>meterValue(p,a)-meterValue(p,b))[0];
 const topic=key!=="Quick"?key:p.sickUntil>state.minutes?"Health":meterValue(p,lowest)<52?lowest:unreadFor(p)?"Social":state.minutes%1440>1320&&p.energy<80?"Energy":"Fun";
 if(key==="Quick")b.append(el("strong","","Suggested · "+topic));
 const options=needs[topic]||all;
 for(const name of options)btn(b,name,()=>doAction(p,name));
 const extra=pins.filter(x=>!options.includes(x));
 if(extra.length)b.append(el("strong","","Pinned"));
 for(const name of extra)btn(b,name,()=>doAction(p,name));
 if(p.driveQueue501?.length)btn(b,"Cancel drive · "+p.driveQueue501[0].name,()=>{delete p.driveQueue501;p.route=null;save();quick(p,key)});
 if(p.homeTask)btn(b,"Cancel · "+p.homeTask.name,()=>{delete p.homeTask;p.route=null;save();quick(p,key)});
 btn(b,"Edit pins",()=>quick(p,key,true));
}
let watch=null;
function watchStart(p){
 const body=page("Watch their day");
 body.append(el("p","","Follow until midnight. Drag the map or close an interior to stop."));
 const options={auto:true,rotate:false};
 for(const [k,name] of [["auto","Enter buildings automatically"],["rotate","Switch household members every 15 seconds"]]){
  const x=btn(body,name,()=>{options[k]=!options[k];x.classList.toggle("primary",options[k])},options[k]);
 }
 btn(body,"Watch "+p.name,()=>{
  close();watch={...options,p,day:Math.floor(state.minutes/1440),last:performance.now()};
  following=p;focus(p)
 },true);
 btn(body,"Day highlights",()=>{const b=page("Day highlights",()=>watchStart(p));const rows=(state.log||[]).filter(e=>e.m>=Math.floor(state.minutes/1440)*1440&&String(e.t).includes(p.name)).slice(-12);if(!rows.length)b.append(el("p","",statusText(p)));for(const e of rows)b.append(el("p","",clockText(e.m)+" · "+e.t))});
}
function endWatch(){
 if(!watch)return;
 watch=null;following=null;if(selected)renderCard();
}
function checkWatch(){
 if(!watch)return;
 if(following!==watch.p||watch.day!==Math.floor(state.minutes/1440)||(watch.entered&&!INU&&!HIV))return endWatch();
 if(watch.entered)return;
 if(watch.rotate&&performance.now()-watch.last>=15000&&watch.p.home){
  const group=state.people.filter(c=>c.home&&mDist(c.home,watch.p.home)<3);
  watch.p=group[(group.indexOf(watch.p)+1)%group.length]||watch.p;
  watch.last=performance.now();following=watch.p;focus(watch.p);
 }
 if(watch.auto&&!dialog.open&&canEnter(watch.p)){inside(watch.p);watch.entered=!!(INU||HIV)}
}
function canEnter(p){
 if(p.resp||p.yard499||p.trip||p.getaway&&p.getaway.phase!=="stay")return false;
 return (p.getaway&&state.retreats?.some(v=>stayingHere501(p,v)))||state.people.some(q=>q.home&&distM(q.home.lng,q.home.lat,p.lng,p.lat)<25)||state.places.some(q=>distM(q.x,q.y,p.lng,p.lat)<45&&piHas(q))
}
function card(p,tabs){
 closePop();
 const detail=$("cmin");detail.className="link499";detail.textContent=CT.min?"Details":"Hide";
 detail.setAttribute("aria-label",detail.textContent);detail.setAttribute("aria-expanded",String(!CT.min));
 const title=$("cname").parentElement;title.onclick=$("cface").onclick=()=>detail.click();
 const entry=el("button","link499");entry.id="goInside";detail.before(entry);entryButton(p);
 if(CT.min)return;
 const tools=el("div","cardTiles");$("card").append(tools);
 const section=btn(tools,CT.tab+" ▾",()=>dropdown(section,tabs.map(t=>[t==="Explore"?"Explore · Pets, trips & more":t,()=>{CT.tab=t;renderCard()},t===CT.tab])));
 section.className="section499";section.setAttribute("aria-expanded","false");
 if(SET.palette==="Classic")btn(tools,"Phone",()=>phone(p,true)).className="link499";
 else{
  tile(tools,"Phone","phone",()=>phone(p,true),unreadFor(p));
  tile(tools,"Quick","star",()=>quick(p));
 }
 const sizes=["Compact","Normal","Large","Extra tall"];
 const action=btn(tools,"Actions ▾",()=>dropdown(action,[
  ["Menu size · "+sizes[SET.panel||0],()=>{SET.panel=((SET.panel||0)+1)%4;save();renderCard()}],
  ["Watch their day",()=>watchStart(p)],["Locate",()=>{following=null;map.flyTo({center:[p.lng,p.lat],zoom:Math.max(16.5,map.getZoom())})}],
  [following===p?"Stop following":"Follow",()=>{following=following===p?null:p;if(following)map.flyTo({center:[p.lng,p.lat],zoom:Math.max(16.5,map.getZoom())})}],
  ["Open home",()=>openHomeDlg(p)],[p.fav?"Remove favorite":"Add favorite",()=>{p.fav=!p.fav;save();buildChips()}],
  [p.id===state.mainId?"Clear main character":"Make main character",()=>main(p)],
  ["Plan trip",()=>planTrip(p)],["Customize",()=>openCreate(p)],["Delete",()=>confirmDelete(p)]
 ]));action.className="link499";action.setAttribute("aria-expanded","false");
 const handle=el("div","sizeHandle");handle.setAttribute("role","separator");handle.setAttribute("aria-label","Resize character details");handle.tabIndex=0;
 const b=el("div");b.id="cbody";$("card").append(handle,b);
 const preset=SET.panel||0,k="size488"+(Math.min(innerWidth,innerHeight)>=600?"tablet":"phone")+preset;
 function resize(height){
  const max=Math.max(82,Math.floor(innerHeight*.6)),value=Math.round(Math.min(max,Math.max(82,height)));
  b.style.maxHeight=value+"px";
  handle.setAttribute("aria-valuemin","82");handle.setAttribute("aria-valuemax",String(max));handle.setAttribute("aria-valuenow",String(value));
  handle.setAttribute("aria-controls","cbody")
 }
 resize(SET[k]||Math.min(640,Math.max(92,innerHeight*[.22,.29,.39,.54][preset])));
 let start;
 handle.onpointerdown=e=>{handle.setPointerCapture(e.pointerId);start=e.clientY+parseFloat(b.style.maxHeight)};
 handle.onpointermove=e=>{if(handle.hasPointerCapture(e.pointerId))resize(start-e.clientY)};
 handle.onpointerup=()=>{SET[k]=parseFloat(b.style.maxHeight);save()};
 handle.onkeydown=e=>{if(["ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();resize(parseFloat(b.style.maxHeight)+(e.key==="ArrowUp"?24:-24));handle.onpointerup()}};
 renderTab();
}
function entryButton(p){
 const x=$("goInside");if(!x)return;
 const stop=watch?.p===p;
 x.hidden=!stop&&!canEnter(p);x.textContent=stop?"Stop":"Go inside";x.onclick=stop?endWatch:()=>inside(p);
}
function extraSection(p,b){
 if(CT.tab==="Explore"){
  const section=(label,items)=>{
   b.append(el("h4","",label));const row=el("div","life-row");b.append(row);
   for(const [name,fn] of items)btn(row,name,fn).className="ob";
  };
  section("Home & hobbies",[["Grow & deliver",()=>farm(p)],["Night sky",()=>nightSky(p)],["Pets & Pawprints",()=>pawprints(p)],["Vacation homes",()=>retreats(p)],["Properties",()=>phone(p,false,"Homes")],["LifeSim FM",()=>apps(p).Radio()],["Neighborhood",()=>phone(p,false,"Town")],["Weekend Hunt",()=>weekend(p,()=>phone(p,false,"Homes"))],["Music",()=>phone(p,false,"Music")],["Life",()=>phone(p,false,"Life")]]);
  section("Travel & outings",[["Plan trip",()=>planTrip(p)],["Planner",()=>phone(p,false,"Planner")],["Transit",()=>phone(p,false,"Transit")]]);
  const next=(state.vacs||[]).filter(v=>v.startAbs>=state.minutes&&(v.charId===p.id||v.party?.includes(p.id))).sort((a,b)=>a.startAbs-b.startAbs)[0];
  if(next)b.append(el("p","","Next vacation · "+(next.dest||"Trip")+" · "+dateText(next.startAbs)+" · "+clockText(next.startAbs)));
  const travel=p.getaway||p.tour;
  if(travel){
   const ids=new Set([p.id,...(travel.party||[])]),pets=new Set(travel.pets||travel.animals||[]);
   for(const [aboard,label] of [[true,"Traveling pets"],[false,"Free home care"]]){
    const names=state.pets.filter(q=>ids.has(q.owner)&&pets.has(q.id)===aboard).map(q=>q.name);
    if(names.length)b.append(el("p","",label+" · "+names.join(", ")))
   }
  }
  section("Friends & family",[["Family",()=>familyDlg(p)],["Romance",()=>phone(p,false,"Romance")],["Messages",()=>inbox(p)]]);
 }else if(CT.tab==="Personality"){
  b.append(el("h4","","What makes "+p.name+" tick"));
  for(const key of p.traits||[]){const t=gi(TRAITS,key);if(t)b.append(el("p","",t[1]+" · "+t[3]))}
  if(p.hobby)b.append(el("p","","Favorite hobby · "+(gi(SKILLS,p.hobby)?.[1]||p.hobby)));
  b.append(el("h4","","Favorite places"));
  const entries=state.places.filter(q=>p.venueCounts?.[q.id]>0).sort((q,z)=>p.venueCounts[z.id]-p.venueCounts[q.id]);
  if(!entries.length)b.append(el("p","","Favorites appear after visits."));
  for(const q of entries.slice(0,3))b.append(el("p","",q.name+" · "+p.venueCounts[q.id]+" visits"));
  const friends=contacts(p).filter(q=>relBetween(p,q).k==="FRIEND");
  b.append(el("h4","","Friends · "+friends.length));
  for(const q of friends)btn(b,q.name+" · "+bondOf(p.id,q.id)+"/100",()=>relDialog(p,q.id)).className="ob";
 }else if(CT.tab==="Status"){
  const t=el("div","thought");t.append(el("strong","","On my mind"),el("p","", "“"+thought(p)+"”"));t.lastChild.id="mind499";b.prepend(t);
  if(p.orient)b.prepend(el("small","",p.orient));
  for(const [id,key] of [["h","Hunger"],["e","Energy"],["f","Fun"],["hl","Health"],["social","Social"],["wash","Hygiene"]]){
   const row=$("nb-"+id)?.closest(".need");if(!row)continue;
   row.dataset.need=key;row.tabIndex=0;row.setAttribute("role","button");row.onclick=()=>quick(p,key);
   row.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();row.click()}};
  }
 }
}

function thought(p){
 if(p.sickUntil>state.minutes)return "I should take it easy today.";
 if(p.hunger<35)return "I could really use something to eat.";
 if(p.energy<30)return "I’m running on fumes.";
 if(p.fun<35)return "I need a break. Maybe a game?";
 if(p.getaway)return "I’m glad we got away for a bit.";
 if(p.phase==="work")return "I wonder what I’ll do after work.";
 const friend=contacts(p).find(q=>distM(p.lng,p.lat,q.lng,q.lat)<30);
 if(friend)return "It’s nice having "+friend.name+" around.";
 return p.hobby?"I should make time for "+String(p.hobby).toLowerCase().replaceAll("_"," ")+".":"I’m curious what’s happening around town.";
}
function inside(p){
 close();
 const v=p.getaway&&state.retreats?.find(h=>h.id===p.getaway.id);
 if(stayingHere501(p,v))return openHomeInside(house(p,v));
 const visitor=admitted(p);
 if(visitor){const host=state.people.find(q=>q.unitKey===visitor);if(host)return openHomeInside(host)}
 const resident=p.home&&distM(p.home.lng,p.home.lat,p.lng,p.lat)<25?p:state.people.find(q=>q.home&&distM(q.home.lng,q.home.lat,p.lng,p.lat)<25);
 const z=state.places.filter(q=>piHas(q)&&distM(q.x,q.y,p.lng,p.lat)<45).sort((a,b)=>distM(a.x,a.y,p.lng,p.lat)-distM(b.x,b.y,p.lng,p.lat))[0];
 if(z&&(!resident||p.phase==="work"||p.phase==="visit"))return insideOpen(z);
 if(resident&&resident.unitKey&&p.unitKey!==resident.unitKey){const b=state.blocks492?.find(b=>b.units.some(u=>u.key===resident.unitKey));if(b)return apartments(p,b);return toast("Private apartment.")}
 if(resident)return openHomeInside(resident);
 toast("No accessible interior at this location.");
}
function task(p,name){
 if(!p.home||p.yard499||p.run499||p.trip||p.tour||p.resp||p.getaway||p.stay)return toast("A home and a free character are needed.");
 if(name==="Eat"&&!(p.meals>0)&&p.money<5)return toast("A meal costs $5.");
 delete p.driveQueue501;p.homeTask={name};p.route=null;save();toast("Heading home · "+name);
}
function move(p,dt){
 if(p.yard499){
  if(state.minutes<p.yard499.end&&p.home&&homeDist(p)<35)return true;
  if(state.minutes>=p.yard499.end){
   p.fun=Math.min(100,p.fun+15);
   if(p.yard499.name==="Outdoor shower")p.hygiene=100;
   if(p.yard499.name==="Grill")p.hunger=Math.min(100,p.hunger+30)
  }
  delete p.yard499
 }
 if(p.run499)return progressRun(p,dt);
 if(p.driveQueue501?.length&&!p.trip&&!p.tour&&!p.getaway&&!p.stay){
  const q=p.driveQueue501,j=q[0];
  if(j.until==null){
   const mode=p.mode;p.mode="Car";
   try{if(!walkTo(p,dt,j.lon,j.lat,"drive501:"+j.lon+","+j.lat))return true}
   finally{p.mode=mode}
   j.until=state.minutes+j.duration;p.route=null;
  }
  if(state.minutes>=j.until){
   q.shift();
   if(!q.length){
    if(homeDist(p)>15)q.push({mode:"CAR",name:"Return home",lat:p.home.lat,lon:p.home.lng,duration:0});
    else delete p.driveQueue501
   }
   save()
  }
  return true
 }
 if(p.getaway){
  const g=p.getaway,driver=g.driver501!=null?personById(g.driver501):null;
  if(driver&&driver!==p&&driver.getaway?.id===g.id&&driver.getaway.phase===g.phase){
   if(g.phase==="stay"){if(blockOf(p).k==="SLEEP")p.energy=Math.min(100,p.energy+dt/5);return true}
   p.lng=driver.lng;p.lat=driver.lat;return true
  }
  if(g.driver501!=null&&g.phase!=="stay")delete g.driver501;
  const active=travel(p,dt);
  if(g.driver501==null)for(const id of g.party||[]){
   if(id===p.id)continue;
   const rider=personById(id),r=rider?.getaway;
   if(!r||r.id!==g.id||r.driver501!==p.id)continue;
   if(!active||!p.getaway){rider.lng=p.lng;rider.lat=p.lat;delete rider.getaway;rider.route=null;continue}
   if(r.phase!==g.phase&&r.phase!=="stay"&&g.phase!=="stay"){delete r.driver501;continue}
   rider.lng=p.lng;rider.lat=p.lat;r.phase=g.phase;r.until=g.until;r.stopUntil=g.stopUntil;
  }
  return active
 }
 const t=p.homeTask;if(!t||p.trip||p.tour||p.stay)return false;
 if(!p.home){delete p.homeTask;return false}
 p.asleep=p.toBed=false;
 if(!t.end){
  if(!walkHome(p,dt))return true;
  if(t.name==="Go home"){delete p.homeTask;return true}
  if(t.name==="Eat"&&p.meals>0)p.meals--;else if(t.name==="Eat"){if(p.money<5){delete p.homeTask;return false}p.money-=5}
  t.end=state.minutes+(t.name==="Sleep"?480:needs.Hygiene.includes(t.name)?15:30);
 }
 if(state.minutes>=t.end){
  const k={Eat:"hunger",Rest:"energy",Sleep:"energy",Relax:"energy",Play:"fun","Watch TV":"fun","Play games":"fun"}[t.name];
  if(k)p[k]=Math.min(100,p[k]+(t.name==="Sleep"?100:45));
  if(t.name==="Relax")p.health=Math.min(100,(p.health??100)+5);
  if(needs.Hygiene.includes(t.name)||t.name==="Do laundry")p.hygiene=["Bath","Shower"].includes(t.name)?100:Math.min(100,meterValue(p,"Hygiene")+15);
  delete p.homeTask;save();
 }
 return true;
}
function status(p){
 if(p.driveQueue501?.length&&!p.trip&&!p.tour&&!p.getaway&&!p.stay&&!p.run499){
  const job=p.driveQueue501[0];
  return routeWait501.get(p)===state.minutes?"Waiting for a connected road":job.until!=null?job.name:"Driving · "+job.name
 }
 if(p.trip?.service501)return p.trip.service501.status;
 if(p.tour?.leg?.retry501>state.minutes||p.resp?.r?.retry501>state.minutes)return "Waiting for a road connection";
 if(p.resp?.r?.transfer){const t=p.resp.r.transfer;return (t.until==null?"Taking a patient to ":"At ")+(placeById(t.hospital)?.name||"the hospital")}
 if(p.tour?.party){
  const t=p.tour,others=t.party.map(id=>personById(id)).filter(q=>q&&q!==p&&q.tour?.groupId===t.groupId&&q.tour.stage===t.stage&&distM(q.lng,q.lat,p.lng,p.lat)<60);
  const pets=state.pets.filter(q=>q.owner===p.id&&t.animals?.includes(q.id));
  const withNames=[...others,...pets].map(q=>q.name);
  const action=t.airportHome501?"Heading home from the airport":t.breakUntil>state.minutes?"Roadside break":({toap:"Heading to the airport",fly:"Flying to "+t.dest,fly2:"Flying home",ride:"Going to "+t.base.name,ride2:"Leaving "+t.base.name,stay:p.tourAct||"Staying at "+t.base.name})[t.stage]||"Traveling";
  return action+(withNames.length?" with "+withNames.join(", "):"")
 }
 if(p.yard499)return outdoor[p.yard499.name];
 if(p.run499){const r=p.run499;if(r.retry501)return "Waiting for a connected road";return (r.phase==="back"?"Returning home":r.name)+(r.animal?" · "+r.animal:"")+(r.farm&&r.stops[r.index]?" · "+r.stops[r.index].name:"")}
 if(p.getaway){
   const g=p.getaway,driver=g.driver501!=null?personById(g.driver501):null;
   if(driver&&g.phase!=="stay"&&driver.getaway?.id===g.id)return "Riding with "+driver.name;
   if(g.waiting501)return "Waiting for a connected road · "+g.name;
   if(g.flying)return g.phase==="back"?"Flying home":"Flying to "+g.air.label;
   if(g.phase==="out"&&g.stopUntil>state.minutes)return "Roadside break";
   if(g.air&&g.phase!=="stay"&&g.landed!==g.phase)return "Heading to the airport";
   const others=(p.getaway.party||[]).filter(id=>id!==p.id).map(id=>personById(id)).filter(a=>a?.getaway?.id===p.getaway.id&&a.getaway.phase===p.getaway.phase&&mDist(a,p)<60);
   return ({out:"Going to ",stay:"Staying at ",back:"Heading home from "})[p.getaway.phase]+p.getaway.name+(others.length?" with "+others.map(a=>a.name).join(", "):"");
  }
 if(p.homeTask)return !p.homeTask.end?"Heading home":({Eat:"Eating",Rest:"Resting",Play:"Playing",Sleep:"Sleeping",Relax:"Relaxing","Watch TV":"Watching TV","Play games":"Playing games"})[p.homeTask.name]||p.homeTask.name;
}
const phoneApps={Messages:"loveletter",Contacts:"people",Calls:"phone",Feed:"news",Town:"city",Planner:"clipboard",Life:"family",Homes:"home",Order:"town_food",Romance:"heart",Pets:"paw",Calendar:"calendar",Bank:"purse",Gallery:"picture",Journal:"book",Autonomy:"gear",Music:"town_music_venue",Transit:"train"};
const wallpapers=[["#225d68","#69ae98"],["#463a76","#bd89af"],["#963e35","#ed9b63"],["#172335","#42577a"]];
function phoneScreen(p,name,back,label='Apps') {
 const body=page(p.name+"’s phone");dialog.classList.add("phone499");
 const done=dialog.querySelector("header button");dialog.append(done);done.className="dialogDone";
 if(name){
  const nav=el("div","appNav");btn(nav,label,back);nav.append(el("strong","",name));body.append(nav);
 }
 return body;
}
function phone(p,locked=false,start){
 const body=phoneScreen(p);
 if(!locked){
  const nav=el("div","life-row");btn(nav,"Lock",()=>phone(p,true));nav.append(el("strong","","Apps"));body.append(nav);
 }
 const wall=el("div","wall499");wall.dataset.owner=p.id;
 const pair=wallpapers[p.wallpaper]||(SET.palette==="Classic"?wallpapers[0]:["color-mix(in srgb,#142945,var(--acc) 15%)","#294561"]);
 wall.style.background="linear-gradient("+pair.join(",")+")";body.append(wall);
 const status=el("div","phoneStatus");status.append(el("span","",dateText(state.minutes)),el("span","",(p.charge??100)+"%"));wall.append(status);
 if(p.charge===0){wall.append(el("p","","Battery empty · Recharges at home"));return}
 if(locked){
  const clock=el("div","phoneClock",clockText(state.minutes));wall.append(clock,portrait(p),el("strong","",p.name));
  let last;
  for(const t of state.threads||[])if(t.ids.includes(p.id)&&!t.mute?.includes(p.id)&&t.log.length&&(!last||last.at<t.log.at(-1).at))last=t.log.at(-1);
  if(last){
   const msg=el("div","lastMsg");msg.append(el("strong","",personById(last.by)?.name||"Former resident"),el("div","",last.text));wall.append(msg);
  }
  btn(wall,"Unlock",()=>phone(p),true);
 }else{
  const handlers={Messages:()=>inbox(p),Calendar:()=>{close();openCharCal(p)},...apps(p)};
  if(start&&Object.hasOwn(handlers,start))return handlers[start]();
  const grid=el("div","appGrid");wall.append(grid);
  for(const [name,icon] of Object.entries(phoneApps)){
   tile(grid,name,icon,handlers[name],name==="Messages"?unreadFor(p):0);
  }
 }
 const chooser=el("div","wallColors");wall.append(chooser);
 if(p.wallpaper!=null&&SET.palette!=="Classic")btn(chooser,"Reset",()=>{delete p.wallpaper;save();phone(p,locked)});
 wallpapers.forEach(([color],i)=>{
  const x=btn(chooser,"",()=>{p.wallpaper=i;save();phone(p,locked)});
  x.setAttribute("aria-label","Wallpaper "+(i+1));x.style.background=color;x.style.setProperty("--swatch",color);x.setAttribute("aria-pressed",String(i===p.wallpaper));
 });
}
function updateNeeds(){
 const hour=Math.floor(state.minutes/60);
 for(const p of state.people){
  if(p.needsHour==null)p.needsHour=hour;
  if(p.needsHour!==hour){
   const hours=Math.max(0,Math.min(24,hour-p.needsHour));p.needsHour=hour;
   p.charge=SET.battery===false?100:Math.min(100,Math.max(0,(p.charge??100)+hours*(p.asleep||!p.home||homeDist(p)<30?18:-6)));
   p.hygiene=Math.max(0,meterValue(p,"Hygiene")-hours*2.5);
   p.social=Math.min(100,Math.max(0,meterValue(p,"Social")+hours*(p.phase==="work"?4:p.phase==="social"?25:-2.5)));
  }
  if(p.phase==="visit"||p.phase==="shop"){
   const venue=blockOf(p)?.b;
   if(venue&&venue!==p.lastVenue){p.lastVenue=venue;const counts=p.venueCounts??={};counts[venue]=(Number(counts[venue])||0)+1}
  }else delete p.lastVenue;
 }
 const wall=dialog.querySelector(".wall499");
 if(wall){
  const owner=personById(+wall.dataset.owner),clock=wall.querySelector(".phoneClock");
  if(owner){
   wall.querySelector(".phoneStatus span:last-child").textContent=(owner.charge??100)+"%";
   wall.querySelector(".phoneStatus span").textContent=dateText(state.minutes);
   if(clock)clock.textContent=clockText(state.minutes);
   if((owner.charge===0)!==!!wall.querySelector(":scope > p"))phone(owner,true)
  }
 }
}

// Household activities use simulation hours and the same save as the map.
const crops=["Tomatoes","Carrots","Strawberries","Peppers","Lettuce","Pumpkins"];
const hoursFor=k=>[24,18,30,36,12,48][crops.indexOf(k)];
const recipes={"Tomato sauce":["Tomatoes"],"Stuffed peppers":["Peppers","Rice"],"Berry jam":["Strawberries"],"Pumpkin soup":["Pumpkins","Broth"],Salad:["Lettuce","Tomatoes"],"Carrot cake":["Carrots","Eggs"]};
const seasons=["Spring","Summer","Autumn","Winter"];
const seasonAt=q=>Climate.season(q.lat,Math.floor(localAt(q.lat,q.lng)/1440));
const household=p=>state.people.filter(q=>q.home&&p.home&&hbKey(q)===hbKey(p));
function row(b){const x=el("div","life-row");b.append(x);return x}
function choices(b,options,active,act){
 const r=row(b);for(const option of options)btn(r,option,()=>act(option),active===option);
}
const limits=[0,5,10,25,50,100,500];
function costs(f,kind){
 return f.log.reduce((sum,l)=>l.kind===kind&&l.value<0&&Math.floor(l.at/1440)===Math.floor(state.minutes/1440)?sum-l.value:sum,0)
}
function earn(f,p,label,value){
 const kind=value>=0?"":label==="Fuel"?"Fuel":label==="Seed packet"?"Seeds":"Equipment";
 const cap=f["limit"+kind];
 if(cap&&costs(f,kind)-value>cap){toast(kind+" daily limit reached. Check Money.");return false}
 if(p.money+value<0&&value<0)return false;
 p.money+=value;f.log.unshift({at:state.minutes,label,value,kind});f.log.length=Math.min(100,f.log.length);return true
}
function removeFood(f,k,n){
 f.stock[k]-=n;f.keep[k]=Math.min(f.keep[k]||0,f.stock[k]);f.show[k]=Math.min(f.show[k]||0,f.stock[k]-f.keep[k])
}
function harvest(f,p,only){
 let n=0;
 for(const bed of f.beds)if((!only||bed===only)&&bed.crop&&bed.growth>=hoursFor(bed.crop)){
  const k=bed.crop,q=bed.bonus?8:6;n+=q;f.stock[k]=(f.stock[k]||0)+q;
  p.xp??={};p.xp.GARDENING=(p.xp.GARDENING||0)+6;
  if(skillLevel(p,"GARDENING"))f.seeds[k]=(f.seeds[k]||0)+1;
  delete bed.crop;
 }
 return n;
}
function readFarm(town,p,home){
 const d=home?.farm490||(home?.plot?.length?{}:null);
 if(!p.home||!d)return;
 const key=hbKey(p),farms=town.farms490??={};
 if(Object.hasOwn(farms,key))return;
 const count=(v,max=100000)=>Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0;
 const plot=Array.isArray(home.plot)?home.plot.filter(Array.isArray):[];
 const has=name=>plot.some(a=>a[0]===name);
 const f=farms[key]={...p.home,owner:d.owner??p.id,hour:Math.floor(town.minutes/60),beds:[],seeds:{},keep:{},stock:{},prices:{},show:{},log:[],meals:[],
  open:count(d.open??8,12),close:Math.max(13,count(d.close??18,24)),rain:count(d.rain,8),compost:count(d.compost),scraps:count(d.scraps),starter:!!d.starter,barrel:has("Rain barrel"),sprinkler:has("Sprinkler")};
 for(const k of ["Equipment","Seeds","Fuel"])f["limit"+k]=count(d["limit"+k]);
 f.margin=Math.max(6,Math.min(18,count(home.margin)||6));f.plot=[];if(Number.isInteger(d.van)&&d.van>=0&&d.van<4)f.van=d.van;
 for(const [name,x,y,t] of plot){
  if(!Object.hasOwn(pieces,name)||!Number.isInteger(x)||!Number.isInteger(y))continue;
  const item=[name,x,y,!!t];f.plot.push(item);
  if(name!=="Greenhouse"&&name!=="Raised bed")continue;
  const bed={greenhouse:name==="Greenhouse",plotId:item[4]=crypto.randomUUID()},old=d.beds?.[x+","+y];
  if(crops.includes(old?.crop))Object.assign(bed,{crop:old.crop,growth:count(old.growth,hoursFor(old.crop)),water:count(old.water,100),bonus:!!old.bonus});
  f.beds.push(bed)
 }
 if(!f.beds.length)f.beds.push({});
 for(const k of [...crops,"Rice","Broth","Eggs"]){
  f.stock[k]=count(home.ingredients?.[k]);f.keep[k]=count(d.reserve?.[k],f.stock[k]);
  f.seeds[k]=count(d.seeds?.[k]);f.prices[k]=count(d["price"+k],10)||5;
  f.show[k]=count(d.display?.[k],f.stock[k]-f.keep[k])
 }
 if(Array.isArray(d.meals))for(const m of d.meals)if(m&&Object.hasOwn(recipes,m.dish)&&Number.isFinite(m.expires)&&(m.expires>town.minutes||Number.isFinite(m.frozen)))
  f.meals.push({dish:m.dish,expires:m.expires,frozen:Number.isFinite(m.frozen)?m.frozen:null});
 if(Array.isArray(d.ledger))for(const l of d.ledger.slice(-100))if(l&&Number.isFinite(l.t)&&Number.isFinite(l.value))f.log.unshift({at:l.t,label:String(l.label||"Farm"),kind:String(l.kind||""),value:l.value})
}

const pieces={Path:[1,1],Driveway:[3,2],Parking:[2,4],Fence:[3,1],Gate:[2,1],Tree:[2,2],Flowers:[2,1],Lamp:[1,1],Garden:[3,2],Pool:[6,4],Trampoline:[3,3],Swings:[3,2],Slide:[2,3],Grill:[2,1],"Patio set":[3,3],Porch:[4,2],Deck:[3,3],Sunroom:[4,3],"Outdoor shower":[1,1],Balcony:[4,2],"Fire pit":[2,2],Bench:[2,1],"Raised bed":[3,2],Greenhouse:[5,4],Sprinkler:[1,1],"Rain barrel":[1,1],Composter:[2,1],"Potting bench":[2,1],"Seed shed":[3,2],Crate:[1,1],Cooler:[3,3],"Farm stand":[3,2],"Loading bay":[3,4],Gravel:[1,1]};
const outdoor={Garden:"Tending the garden",Pool:"Swimming",Trampoline:"Jumping on the trampoline",Swings:"Playing on the swings",Slide:"Playing on the slide",Grill:"Grilling dinner","Patio set":"Relaxing on the patio",Porch:"Resting on the porch",Deck:"Sitting on the deck",Sunroom:"Reading in the sunroom","Outdoor shower":"Showering outside",Balcony:"Relaxing on the balcony","Fire pit":"Sitting by the fire",Bench:"Reading outside"};
function yardBounds([name,x,y,t]){
 const [w,h]=pieces[name];return {x,y,w:t?h:w,h:t?w:h}
}
function yardPath(p,f,target){
 const l=hbPeek(p),edge=f.margin||6,w=32+2*edge,h=24+2*edge;
 const index=(x,y)=>(y+edge)*w+x+edge,wall=new Uint8Array(w*h);
 let start=index(16,24);
 if(l){
  hgPlan(l).grid.forEach((v,i)=>{if(v>=0)wall[index(i%32,Math.floor(i/32))]=1});
  const code=hgFront(l);
  if(code>=0){
   const x=(code>>1)%64,y=code>>7;
   start=hgInsideCell(l,code)===y*32+x?index(x-(code&1),y-1+(code&1)):index(x,y)
  }
 }
 for(const v of f.plot){
  if(v===target||["Path","Gate","Driveway","Parking","Flowers","Gravel","Loading bay"].includes(v[0]))continue;
  const a=yardBounds(v);
  for(let i=a.x;i<a.x+a.w;i++)for(let j=a.y;j<a.y+a.h;j++)wall[index(i,j)]=1
 }
 if(wall[start])return [];
 const goal=yardBounds(target),prev=new Int32Array(w*h).fill(-1),queue=[start];prev[start]=start;
 for(let i=0;i<queue.length;i++){
  const cur=queue[i],x=cur%w-edge,y=Math.floor(cur/w)-edge;
  if(x>=goal.x&&x<goal.x+goal.w&&y>=goal.y&&y<goal.y+goal.h){
   const path=[];for(let k=cur;k!==start;k=prev[k])path.push([k%w-edge+.5,Math.floor(k/w)-edge+.5]);
   path.push([start%w-edge+.5,Math.floor(start/w)-edge+.5]);return path.reverse()
  }
  for(const n of [cur-1,cur+1,cur-w,cur+w])if(prev[n]===-1&&!wall[n]&&Math.abs(n%w-cur%w)<=1){prev[n]=cur;queue.push(n)}
 }
 return []
}
function useOutdoor(p,f,v){
 const [name,x,y]=v;
 if(!available(p)||p.errand)return "Wait until they’re free at home.";
 if(p.age<4||(["Slide","Trampoline","Swings"].includes(name)&&p.age>15)||(["Grill","Fire pit"].includes(name)&&p.age<16))return "Choose an age-appropriate activity.";
 const group=household(p);
 if(name==="Pool"&&(!["CLEAR","CLOUDY"].includes(weatherAt(f.lat,f.lng))||p.age<12&&!group.some(a=>a.age>=18&&available(a))))return "Swimming needs good weather and an adult home for young children.";
 if(!yardPath(p,f,v).length)return "No clear path. Leave an opening or add a gate.";
 if(group.some(a=>a.yard499?.x===x&&a.yard499.y===y))return "Already in use.";
 p.yard499={name,x,y,end:state.minutes+25};p.route=null;save();return ""
}
function paintPiece(c,name,w,h,bed){
 c.save();c.scale(w,h);
 const box=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b)};
 const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
 const plank="#a46945",wood="#dfab71",shade="#365c54",cream="#fff2c5",blue="#51bde7";
 if(bed||name==="Garden"){
  box(.02,.02,.96,.96,plank);box(.07,.1,.86,.8,"#6e4635");
  for(const y of [.3,.7])for(const x of [.2,.5,.8]){
   dot(x,y,.109,bed&&!bed.crop?"#945f42":"#568a43");
   if(!bed||bed.crop)dot(x+.035,y-.045,.06,bed?.crop==="Tomatoes"?"#ff7658":"#a0d958")
  }
  if(name==="Greenhouse"){box(0,0,1,1,"#a3edfa55");for(const x of [0,.48,.96])box(x,0,.04,1,cream)}
 }else if(name==="Tree"){
  dot(.55,.57,.43,shade);dot(.44,.42,.4,"#44875b");dot(.36,.3,.22,"#72ab59");dot(.27,.23,.08,"#a5d575")
 }else if(name==="Flowers"){
  for(const x of [.2,.5,.8]){dot(x,.52,.16,"#44875b");dot(x,.4,.12,x===.5?cream:"#ff8d96");dot(x,.4,.05,"#e6a63a")}
 }else if(name==="Pool"){
  box(0,0,1,1,cream);box(.05,.07,.9,.86,blue);box(.09,.12,.82,.77,"#40b4d5");
  for(let i=0;i<4;i++)box(.15+i*.16,.3+(i%2)*.25,.12,.025,"#bcf5ff");
  dot(.72,.7,.14,"#ff9271");dot(.72,.7,.075,blue)
 }else if(["Path","Gravel","Parking","Loading bay","Driveway"].includes(name)){
  box(0,0,1,1,name==="Path"?"#decbb0":"#859491");
  if(name==="Loading bay"||name==="Parking"){
   box(.06,.04,.88,.045,cream);for(const x of [.06,.9])box(x,.04,.04,.86,cream);
   c.fillStyle=cream;c.font="bold .42px sans-serif";c.fillText(name==="Parking"?"P":"↓",.34,.65)
  }
 }else if(name==="Outdoor shower"){
  box(.02,.02,.96,.96,cream);dot(.5,.5,.36,"#75bfdc");dot(.5,.5,.13,shade)
 }else if(name==="Fence"||name==="Gate"){
  box(0,.36,1,.28,plank);
  for(let i=0;i<6;i++)box(i*.17,.2,.11,.6,name==="Gate"?cream:"#ca925c")
 }else if(name==="Trampoline"){
  dot(.5,.5,.47,"#409ccc");dot(.5,.5,.4,shade);dot(.5,.5,.12,blue)
 }else if(name==="Swings"){
  box(.02,.12,.96,.15,plank);
  for(const x of [.27,.73]){
   for(const d of [-.12,.12])box(x+d,.25,.025,.48,shade);
   box(x-.16,.66,.35,.16,"#ffbc52")
  }
 }else if(name==="Slide"){
  box(.19,.04,.62,.92,"#da634b");box(.29,.09,.42,.82,"#ffbf5b");
  for(let i=0;i<3;i++)box(.29,.09+i*.08,.42,.028,cream)
 }else if(name==="Bench"){
  box(.02,.11,.96,.81,plank);box(.02,.32,.96,.05,cream);box(.02,.67,.96,.05,wood)
 }else if(name==="Grill"){
  box(.04,.03,.92,.94,shade);for(let i=1;i<=6;i++)box(i*.14,.19,.026,.62,"#c3cace")
 }else if(["Fire pit","Lamp","Rain barrel","Sprinkler"].includes(name)){
  dot(.5,.53,.46,shade);dot(.5,.48,.36,name==="Lamp"?cream:name==="Fire pit"?"#f58649":name==="Grill"?plank:blue);
  if(name==="Fire pit")dot(.47,.44,.18,"#ffda79")
 }else{
  box(0,.08,1,.84,plank);for(let i=0;i<5;i++)box(.025+i*.2,.11,.155,.77,wood);
  if(name==="Sunroom")box(.08,.15,.84,.7,"#baf0fbab");
  if(name==="Patio set"){dot(.5,.5,.3,cream);for(const x of [.1,.9])box(x-.07,.32,.14,.36,shade)}
  if(!["Deck","Porch","Balcony","Sunroom","Patio set"].includes(name)){c.fillStyle="#442e26";c.font="bold .31px sans-serif";c.fillText(name,.04,.6,.92)}
 }
 c.restore()
}


function cookout(p,f){
 const b=page("Backyard cookout",()=>yard(p,f)),chosen=new Set();
 if(!f.plot.some(v=>v[0]==="Grill"&&yardPath(p,f,v).length)||p.age<18){
  b.append(el("p","","An adult host and an accessible grill are required."));return
 }
 b.append(el("strong","","Invite guests"));
 const names=row(b);
 for(const q of new Set([...household(p),...contacts(p)])){
  if(q===p||!q.home||q.tour||q.getaway||q.trip)continue;
  const button=btn(names,q.name,()=>{
   if(chosen.has(q))chosen.delete(q);else chosen.add(q);
   button.classList.toggle("primary",chosen.has(q));button.setAttribute("aria-pressed",String(chosen.has(q)));review()
  })
 }
 const seats=f.plot.reduce((s,v)=>s+(v[0]==="Bench"?2:v[0]==="Patio set"?4:0),0);
 const info=el("p"),note=el("small");b.append(info,note);
 let sent=false;
 function review(){
  const at=state.minutes+120,total=chosen.size+1,cost=total*6;
  info.textContent="In 2 hours · "+total+" of "+seats+" seats · Food "+money(cost);
  const busy=[p,...chosen].some(q=>q.tour||q.getaway||q.trip||hangoutsOf(q).some(v=>v.startAbs<at+120&&v.startAbs+v.minutes>at));
  note.textContent=total>seats?"Add a bench or patio set for your guests.":p.money<cost?"Not enough for food.":busy?"Someone already has plans.":!chosen.size?"Choose a guest.":"Two hours · Grill, eat together and clean up";
  invite.disabled=sent||busy||!chosen.size||total>seats||p.money<cost;
  return {cost,at}
 }
 const invite=btn(b,"Buy food and invite",()=>{
  const {cost,at}=review();if(invite.disabled)return;
  sent=true;invite.disabled=true;p.money-=cost;
  if(scheduleGroupHangout(p,[...chosen],at,p,null,null,120,"cookout",false,"Backyard cookout"))close();
  else{p.money+=cost;sent=false;review()}
 },true);
 review()
}
function yard(p,f){
 const b=page("Edit yard",()=>farm(p)),tools=row(b),pick=el("select"),note=el("small"),wrap=el("div","yard-window"),canvas=el("canvas");
 tools.classList.add("yard-tools501");
 wrap.tabIndex=0;wrap.setAttribute("role","region");wrap.setAttribute("aria-label","Yard plan. Arrow keys move one tile. Enter selects or places. Escape cancels selection.");
 note.setAttribute("role","status");canvas.setAttribute("aria-label","Yard layout");
 pick.setAttribute("aria-label","Yard item");
 const plot=f.plot??=[],undo=f.undo501??=[];
 const use=btn(tools,"Use",()=>{
  const v=plot[selectedPiece];if(!v||!outdoor[v[0]])return;
  const error=useOutdoor(p,f,v);
  if(error)note.textContent=error;else{close();toast(outdoor[v[0]])}
 },true);
 const visitors=()=>household(p).filter(q=>q.yard499?.end>state.minutes);
 const occupied=()=>visitors().length>0;
 const portraits=new Map();
 let lastVisitors="";
 const keyFor=group=>JSON.stringify(group.map(q=>[q.id,q.yard499]));
 activityRefresh=()=>{if(keyFor(visitors())!==lastVisitors)draw()};
 let turn=false,selectedPiece=-1,margin=f.margin||6,size=17,cursor=null;
 const bounds=yardBounds;
 function valid(piece){
  const {x,y,w,h}=bounds(piece);
  if(x< -margin||y< -margin||x+w>32+margin||y+h>24+margin||x<32&&y<24&&x+w>0&&y+h>0)return false;
  return !plot.some((v,i)=>{if(i===selectedPiece)return false;const z=bounds(v);return x<z.x+z.w&&x+w>z.x&&y<z.y+z.h&&y+h>z.y})
 }
 const count=name=>plot.filter(v=>v[0]===name).length;
 for(const bed of f.beds){
  const type=bed.greenhouse?"Greenhouse":"Raised bed";
  if(!bed.plotId)bed.plotId=crypto.randomUUID();
  if(!plot.some(v=>v[4]===bed.plotId))plot.push([type,null,null,false,bed.plotId])
 }
 const inventory=plot.filter(v=>v[1]==null);
 for(const v of inventory)plot.splice(plot.indexOf(v),1);
 for(const name of ["Rain barrel","Sprinkler"])if(f[name==="Sprinkler"?"sprinkler":"barrel"]&&!count(name))inventory.push([name,null,null,false]);
 for(const piece of inventory){
  search:for(let y=-margin;y<24+margin;y++)for(let x=-margin;x<32+margin;x++){
   const v=[piece[0],x,y,false,piece[4]];if(valid(v)){plot.push(v);break search}
  }
 }
 pick.setAttribute("aria-label","Yard item");
 for(const name of Object.keys(pieces))if(!["Raised bed","Greenhouse","Rain barrel","Sprinkler"].includes(name))pick.add(new Option(name,name));
 pick.onchange=()=>{mode="";selectedPiece=-1;turn=false;draw()};
 tools.append(pick);
 btn(tools,"Rotate",()=>{turn=!turn;draw()});
 btn(tools,"Remove",()=>{
  if(selectedPiece<0)return;
  if(occupied()){note.textContent="Wait until everyone finishes outside.";return}
  if(["Raised bed","Greenhouse","Rain barrel","Sprinkler"].includes(plot[selectedPiece][0])){note.textContent="Move growing equipment to keep your plants and supplies.";return}
  remember();plot.splice(selectedPiece,1);finish()
 });
 const snap=()=>({margin,plot:structuredClone(plot)}),redo=[];
 function remember(){undo.push(snap());while(undo.length>12||new TextEncoder().encode(JSON.stringify(undo)).length>32768)undo.shift();redo.length=0}
 function finish(){selectedPiece=-1;turn=false;save();draw()}
 function restore(from,to){
  if(occupied()||!from.length||drag)return;
  cursor=null;
  const old=from.at(-1);
  if(f.beds.some(d=>d.crop&&!old.plot.some(v=>v[4]===d.plotId))){note.textContent="Harvest planted beds first.";return}
  to.push(snap());from.pop();plot.splice(0,plot.length,...old.plot);f.margin=margin=old.margin;finish()
 }
 btn(tools,"Undo",()=>restore(undo,redo));
 btn(tools,"Redo",()=>restore(redo,undo));
 btn(tools,"Expand lot",()=>{if(!occupied()&&margin<18){remember();f.margin=margin=Math.min(18,margin+3);finish()}});
 btn(tools,"Zoom",()=>{size=size===17?26:17;draw()});
 btn(tools,"Fit",()=>{size=Math.max(3,Math.floor(wrap.clientWidth/(32+margin*2)));draw()});
 let mode="",drag=null;
 function toggle(next){mode=mode===next?"":next;selectedPiece=-1;draw()}
 const paint=btn(tools,"Drag paint",()=>toggle("paint"));
 const sweep=btn(tools,"Sweep harvest",()=>toggle("harvest"));
 btn(tools,"More",()=>{
  extra.hidden=!extra.hidden
 });
 const extra=el("div","life-row");extra.hidden=true;
 b.append(extra);
 btn(extra,"Grow",()=>farm(p));
 btn(extra,"Rooms",()=>{close();openHomeBuild(p)});
 btn(extra,"Host cookout",()=>cookout(p,f));
 const equipment=["Raised bed","Greenhouse","Rain barrel","Sprinkler","Potting bench","Crate","Seed shed","Composter","Farm stand","Loading bay","Cooler"];
 btn(extra,"Copy growing layout",()=>{
  state.gardenPlan490=plot.filter(v=>equipment.includes(v[0])).map(v=>v.slice(0,4));
  note.textContent="Copied "+state.gardenPlan490.length+" structures without crops.";save()
 });
 btn(extra,"Paste at same coordinates",()=>{
  if(occupied())return;
  const plan=state.gardenPlan490||[],used=new Set(),next=[];
  if(!plan.length){note.textContent="Copy a growing layout first.";return}
  for(const v of plan){
   const match=plot.find(q=>q[0]===v[0]&&!used.has(q));
   if(!match){note.textContent="Add another "+v[0]+" first.";return}
   used.add(match);next.push([...v,match[4]])
  }
  selectedPiece=-1;
  const old=plot.slice();plot.splice(0,plot.length,...old.filter(q=>!used.has(q)));
  if(!next.every(valid)){plot.splice(0,plot.length,...old);note.textContent="Clear space for the layout first.";return}
  const result=plot.concat(next);plot.splice(0,plot.length,...old);remember();plot.splice(0,plot.length,...result);finish()
 });
 function tile(e){
  const r=canvas.getBoundingClientRect();
  return [Math.floor((e.clientX-r.left)*(32+2*margin)/r.width)-margin,Math.floor((e.clientY-r.top)*(24+2*margin)/r.height)-margin]
 }
 function stroke(e){
  if(!drag||drag.id!==e.pointerId)return;
  const [x,y]=tile(e);
  if(mode==="harvest"){
   for(const v of plot){
    const z=bounds(v);if(x<z.x||y<z.y||x>=z.x+z.w||y>=z.y+z.h)continue;
    const bed=f.beds.find(d=>d.plotId===v[4]);
    if(bed)drag.total+=harvest(f,p,bed)
   }
  }else{
   const {w,h}=bounds([pick.value,x,y,turn]);
   for(let i=0;i<140;i++){
    if(!drag.at)drag.at=[x,y];
    else{
     const dx=x-drag.at[0],dy=y-drag.at[1];
     if(Math.abs(dx)<w&&Math.abs(dy)<h)break;
     if(Math.abs(dx)>=w&&(Math.abs(dy)<h||Math.abs(dx)>=Math.abs(dy)))drag.at[0]+=w*Math.sign(dx);
     else drag.at[1]+=h*Math.sign(dy)
    }
    const v=[pick.value,...drag.at,turn];
    if(!valid(v))break;
    if(!drag.total)remember();
    plot.push(v);drag.total++
   }
  }
  draw();note.textContent=(mode==="harvest"?"Picked ":"Placed ")+drag.total
 }
 canvas.onpointerdown=e=>{
  if(!mode||drag||occupied())return;
  canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,total:0};stroke(e)
 };
 canvas.onpointermove=stroke;
 canvas.onlostpointercapture=()=>{if(drag?.total)save();drag=null};

 b.append(note,wrap);wrap.append(canvas);
 function draw(){
  paint.hidden=!["Path","Fence","Gravel"].includes(pick.value);
  paint.classList.toggle("primary",mode==="paint");sweep.classList.toggle("primary",mode==="harvest");
  canvas.style.touchAction=mode?"none":"auto";
  const active=selectedPiece<0?pick.value:plot[selectedPiece][0];
  use.hidden=selectedPiece<0||!outdoor[active];use.textContent=outdoor[active]||"Use";
  note.textContent=(selectedPiece<0?"Place ":"Move ")+active+(turn?" · rotated":"")+" · Tap an item to select it or tap grass to place. Scroll to pan.";
  if(mode)note.textContent=mode==="paint"?"Drag to lay "+active+". Tap Drag paint again to pan.":"Drag across ripe beds to collect crops.";
  if(canvas.width!==(32+2*margin)*size)canvas.width=(32+2*margin)*size;
  if(canvas.height!==(24+2*margin)*size)canvas.height=(24+2*margin)*size;
  canvas.getContext("2d").resetTransform();
  const c=canvas.getContext("2d");c.scale(size,size);c.translate(margin,margin);
  c.fillStyle="#bada97";c.fillRect(-margin,-margin,canvas.width,canvas.height);
  c.fillStyle="#a4c989";for(let x=-margin;x<32+margin;x++)for(let y=-margin;y<24+margin;y++)if((x+y)%2)c.fillRect(x,y,1,1);
  const l=hbPeek(p);
  if(l){
   c.fillStyle="#f8e6c7";hgPlan(l).grid.forEach((v,i)=>{if(v>=0)c.fillRect(i%32,Math.floor(i/32),1,1)})
  }else{c.fillStyle="#f8e6c7";c.fillRect(8,6,16,11)}
  c.fillStyle="#715646";c.font="bold 1px sans-serif";c.fillText("Home",14,12);
  c.strokeStyle="#58795e";c.lineWidth=.09;c.setLineDash([.35,.25]);c.strokeRect(0,0,32,24);c.setLineDash([]);
  const target=plot[selectedPiece];
  if(target){
   const path=yardPath(p,f,target);
   if(!path.length)note.textContent=active+" · No clear path. Leave an opening or add a gate.";
   c.beginPath();for(const [x,y] of path)c.lineTo(x,y);c.lineWidth=.16;c.strokeStyle="#0b6075";c.stroke()
  }
  plot.forEach((v,i)=>{
   const {x,y,w,h}=bounds(v),bed=f.beds.find(d=>d.plotId===v[4]);
   c.save();c.translate(x,y);
   if(v[3]){c.translate(w,0);c.rotate(Math.PI/2)}
   paintPiece(c,v[0],v[3]?h:w,v[3]?w:h,bed);c.restore();
   if(i===selectedPiece){c.strokeStyle="#ffef4a";c.lineWidth=.2;c.strokeRect(x,y,w,h)}
  })
  const group=visitors();
  lastVisitors=keyFor(group);
  canvas.setAttribute("aria-label",["Yard layout",...group.map(q=>q.name+" · "+(outdoor[q.yard499.name]||q.yard499.name))].join(". "));
  for(const q of group){
   const act=q.yard499,item=plot.find(v=>v[0]===act.name&&v[1]===act.x&&v[2]===act.y);
   if(!item)continue;
   if(!portraits.has(q))portraits.set(q,faceCanvas(q.look,64));
   const z=bounds(item),span=Math.max(1.25,16/size);
   c.drawImage(portraits.get(q),z.x+(z.w-span)/2,z.y+(z.h-span)/2,span,span)
  }
  if(cursor){
   const [x,y]=cursor;
   c.setLineDash([]);c.lineWidth=.22;c.strokeStyle="#143148";c.strokeRect(x,y,1,1);
   const piece=plot.find(v=>{const z=bounds(v);return x>=z.x&&x<z.x+z.w&&y>=z.y&&y<z.y+z.h});
   note.textContent+=" Row "+(y+margin+1)+", column "+(x+margin+1)+" · "+(piece?.[0]||(x>=0&&x<32&&y>=0&&y<24?"Home":"Grass"))
  }
 }
 wrap.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||drag)return;
  const step={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
  if(e.key==="Escape"&&(cursor||selectedPiece>=0||mode)){
   e.preventDefault();cursor=null;selectedPiece=-1;turn=false;mode="";draw();return
  }
  if(!step&&e.key!=="Enter")return;
  e.preventDefault();
  if(mode){note.textContent="Turn off drag or sweep mode to select individual items.";return}
  cursor??=[-margin,-margin];
  if(!step){if(!e.repeat)activate(...cursor);return}
  cursor=cursor.map((v,i)=>Math.max(-margin,Math.min((i?24:32)+margin-1,v+step[i])));
  draw();
  const box=wrap.getBoundingClientRect(),rect=canvas.getBoundingClientRect();
  for(const [i,start,end,scroll,length,tiles] of [[0,"left","right","scrollLeft","width",32],[1,"top","bottom","scrollTop","height",24]]){
   const unit=rect[length]/(tiles+margin*2),pos=rect[start]+(cursor[i]+margin)*unit;
   wrap[scroll]+=Math.min(0,pos-box[start]-4)+Math.max(0,pos+unit-box[end]+4)
  }
 };
 canvas.onclick=e=>{
  if(mode)return;
  const rect=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-rect.left)/rect.width*canvas.width/size)-margin,y=Math.floor((e.clientY-rect.top)/rect.height*canvas.height/size)-margin;
  cursor=null;activate(x,y)
 };
 function activate(x,y){
  const hit=plot.findIndex(v=>{const z=bounds(v);return x>=z.x&&x<z.x+z.w&&y>=z.y&&y<z.y+z.h});
  if(hit!==-1&&hit!==selectedPiece){selectedPiece=hit;turn=plot[hit][3];draw();return}
  if(occupied()){note.textContent="Wait until everyone finishes outside.";return}
  const value=selectedPiece<0?[pick.value,x,y,turn]:[plot[selectedPiece][0],x,y,turn,plot[selectedPiece][4]];
  if(!valid(value)){note.textContent="Keep the house clear and stay inside the lot without overlapping.";return}
  remember();if(selectedPiece<0)plot.push(value);else plot[selectedPiece]=value;finish()
 };
 draw();save()
}

function available(p){
 return !!p?.home&&!p.yard499&&!p.resp&&!p.trip&&!p.tour&&!p.stay&&!p.getaway&&!p.run499&&!p.homeTask&&!p.asleep&&homeDist(p)<35
}
function startRun(p,run,persist=true){
 p.run499={...run,phase:"out",index:0,oldMode:p.mode};
 p.mode=run.mode;p.route=p.to=null;
 if(persist)save()
}
function stopRun(p){
 const run=p.run499;if(!run)return;
 p.mode=run.oldMode;p.route=p.to=null;delete p.run499;
 if(run.dogJob&&run.index>=run.stops.length){p.money+=12;toast(p.name+" earned $12 walking "+run.animal)}
 if(run.pet!=null){
  const q=state.pets.find(q=>q.id===run.pet);
  if(q){
   q.walking=false;q.happy=1;
   const d=q.paw??={};d.why=run.name+" with "+p.name;
   (d.trail??=[]).push({t:state.minutes,why:d.why});d.trail=d.trail.slice(-120)
  }
 }
 p.fun=Math.min(100,p.fun+10);save()
}
function routeReady(p,run,target){
  if(!run.farm||!target||distM(p.lng,p.lat,target.x,target.y)<60)return true;
  const key=run.phase==="back"?"home":"run499:"+run.index;
  if(run.ready===key&&p.route&&p.rkey===key)return true;
  const tiles=corridorTiles(p.lng,p.lat,target.x,target.y);
  if(!run.waitAt){
   run.waitAt=Date.now();tiles.forEach(k=>enqueueTile(k,true))
  }
  if(tiles.some(k=>!TREADY[k]&&!TFAIL[k])&&Date.now()-run.waitAt<5000)return false;
  if(run.retry501>Date.now())return false;
  const result=routeBit(p,target.x,target.y,1);
  if(!result.path?.length){
   if(!run.retry501)toast("Waiting for a connected road. Retrying automatically.");
   run.retry501=Date.now()+8000;delete run.waitAt;
   return false
  }
  delete run.retry501;
  p.route=result.path||[];p.ri=0;p.rkey=key;p.routeAt=Date.now();
  run.ready=key;delete run.waitAt;return true
}
function progressRun(p,dt){
 const run=p.run499;
 if(!p.home){stopRun(p);return true}
 const target=run.stops[run.index];
 if(run.phase==="back"||!target){
  if(routeReady(p,run,{x:p.home.lng,y:p.home.lat})&&walkHome(p,dt))stopRun(p);
 }else if(run.phase==="out"){
  if(routeReady(p,run,target)&&walkTo(p,dt,target.x,target.y,"run499:"+run.index)){
   run.phase="visit";run.end=state.minutes+(target.duration??run.duration);p.route=null;
   const other=run.partner!=null&&personById(run.partner)?.run499;
   if(other?.partner===p.id&&other.phase==="visit")other.end=run.end;
   save()
  }
 }else if(state.minutes>=run.end){
  const other=run.partner!=null&&personById(run.partner)?.run499;
  if(other?.partner===p.id&&other.phase==="out"&&state.minutes<run.end+60)return true;
  if(run.farm){
   const f=state.farms490?.[run.farm];
   if(f)earn(f,p,target.name+" · "+run.crop,run.pay);else p.money+=run.pay;
   toast("Delivered "+run.crop+" to "+target.name)
  }
  run.index++;run.phase=run.index===run.stops.length?"back":"out";save()
 }
 return true
}
function outings(b,p,q,group){
 const busy=state.people.find(a=>a.run499?.pet===q.id);
 if(busy){b.append(el("strong","",status(busy)));return}
 const nearby=(type,radius)=>state.places.filter(z=>z.type===type&&distM(p.home.lng,p.home.lat,z.x,z.y)<=radius).sort((a,b)=>distM(p.home.lng,p.home.lat,a.x,a.y)-distM(p.home.lng,p.home.lat,b.x,b.y))[0];
 let guest;
 const msg=el("small");b.append(msg);
 if(!available(p))msg.textContent="Walks start at home. You can queue one appointment.";
 if(p.booking491){
  b.append(el("small","",p.booking491.name+" · waiting for "+p.name+" to be free at home."));
  btn(b,"Cancel appointment",()=>{delete p.booking491;save();pawprints(p,q,"Outings")});return
 }
 function leave(name,minutes,place,cost,walk=false){
  const plus=walk?guest:null;
  if(!walk&&!available(p)){
   if(p.money<cost||state.people.some(a=>a.booking491?.pet===q.id)){msg.textContent="Check your funds or an existing appointment.";return}
   p.booking491={name,cost,pet:q.id,place:{x:place.x,y:place.y,name:place.name,clinic:place.name==="Mobile clinic"}};
   save();pawprints(p,q,"Outings");return
  }
  if(walk&&p.age<12){msg.textContent="Walkers must be at least 12.";return}
  if(!available(p)||plus&&!available(plus)||p.money<cost||q.walking||personById(q.owner)?.getaway){msg.textContent="Check funds, pet and companion availability at home.";return}
  const stops=[{name:place.name,x:place.x,y:place.y}],mode=walk?"Walk":p.mode;
  p.money-=cost;q.walking=true;
  const duration=walk?(place.name==="Neighborhood"?3:12):minutes;
  if(plus)startRun(plus,{name,stops,mode,duration,partner:p.id,animal:q.name},false);
  startRun(p,{name,stops,mode,duration,partner:plus?.id,pet:q.id,animal:q.name});
  close();toast(name+" · "+q.name)
 }
 if(q.kind==="DOG"){
  b.append(el("strong","","Walking companion"));
  const guests=row(b);
  function draw(){
   guests.replaceChildren();
   for(const g of [null,...group.filter(a=>a!==p&&a.age>=5&&available(a))])btn(guests,g?.name||"Just us",()=>{guest=g;draw()},!g?!guest:g===guest)
  }
  draw();
  for(const [name,time] of [["Short walk",12],["Long walk",30]]){
   const offset=time*.000067;
   btn(b,name,()=>leave(name,time,{name:"Neighborhood",x:p.home.lng,y:p.home.lat+(p.home.lat>84?-offset:offset)},0,true))
  }
  const park=nearby("PARK",3000);
  if(park)btn(b,"Fetch · "+park.name,()=>leave("Fetch",30,park,0,true))
 }
 const vet=nearby("VET",20000)||{name:"Mobile clinic",x:p.home.lng,y:p.home.lat};
 b.append(el("strong","","Appointments for "+q.name+" · "+vet.name));
 for(const [name,cost] of [["Vet checkup",30],["Grooming",15]])btn(b,name+" · "+money(cost),()=>leave(name,25,vet,cost)).disabled=p.money<cost
}
const paints=[0xf6ad3c,0x37b695,0x3979be,0xdf6857];
function routes(b,p,f,crop,redraw){
 if(p.run499){b.append(el("strong","",status(p)));return}
 const van=f.van>=0;
 if(!van)btn(b,"Buy van · $420",()=>{if(earn(f,p,"Cargo van",-420)){f.van=0;redraw()}}).disabled=p.money<420;
 else{
  const colors=row(b);
  ["Gold","Mint","Blue","Red"].forEach((label,i)=>btn(colors,label,()=>{f.van=i;redraw()},i===f.van));
 }
 const bay=f.plot?.some(v=>v[0]==="Loading bay");
 if(van&&!bay){btn(b,"Place a loading bay",()=>yard(p,f));return}
 const list=state.places.filter(x=>/CAFE|RESTAURANT|FAST_FOOD|DINER|BAKERY/.test(x.type)&&distM(x.x,x.y,f.lng,f.lat)<=30000);
 const dist=z=>distM(z.x,z.y,f.lng,f.lat);
 const chosen=[],pay=2*(f.prices[crop]||5),limit=van?6:2;
 b.append(el("small","",(van?"Cargo van":"Car")+" · "+limit+" stops · 2 "+crop+" per stop · "+money(pay)+" per crate"));
 if(!list.length){b.append(el("small","","No nearby restaurants within 30 km."));return}
 const note=el("small");b.append(note);
 function fuel(){
  const home={x:f.lng,y:f.lat},all=[home,...chosen,home];
  return Math.max(1,Math.ceil(all.slice(1).reduce((sum,z,i)=>sum+distM(all[i].x,all[i].y,z.x,z.y),0)/1609.344*.28))
 }
 function ready(){
  note.textContent=!available(p)||p.age<16?"Choose an available driver at home.":!chosen.length?"Choose stops in delivery order.":(f.stock[crop]||0)-(f.keep[crop]||0)<2*chosen.length?"Not enough unreserved produce.":p.money<fuel()?"Not enough for fuel.":"";
  start.disabled=!!note.textContent;start.textContent="Start route · "+chosen.length+" stops · "+money(fuel())+" fuel";return !start.disabled
 }
 const start=btn(b,"Start route",()=>{
  if(!ready())return;
  if(!earn(f,p,"Fuel",-fuel()))return;removeFood(f,crop,chosen.length*2);
  startRun(p,{name:"Delivering "+crop,mode:"Car",paint:van?paints[f.van]:null,farm:hbKey(p),crop,pay,duration:5,stops:chosen.map(({name,x,y})=>({name,x,y}))});
  close()
 },true);
 for(const z of list.sort((a,b)=>dist(a)-dist(b)).slice(0,16)){
  const button=btn(b,z.name+" · "+(dist(z)/1000).toFixed(1)+" km",()=>{
   if(chosen.includes(z))chosen.splice(chosen.indexOf(z),1);else if(chosen.length<limit)chosen.push(z);
   button.classList.toggle("primary",chosen.includes(z));ready()
  })
 }
 ready()
}


function activityTick(){
 const hour=Math.floor(state.minutes/60);
 for(const f of Object.values(state.farms490||{})){
  if(hour<=f.hour)continue;
  const p=personById(f.owner);
  if(!p||!p.home||state.farms490[hbKey(p)]!==f){f.hour=hour;continue}
  const wet=weatherAt(f.lat,f.lng)==="RAIN",hot=tempAt(f.lat,f.lng)>29;
  for(let h=Math.max(f.hour+1,hour-167);h<=hour;h++){
   if(wet&&f.barrel)f.rain=Math.min(8,f.rain+1);
   for(const b of f.beds){
    if(!b.crop||b.growth>=hoursFor(b.crop))continue;
    if(wet&&!b.greenhouse)b.water=100;
    if(b.water<35&&f.sprinkler&&f.rain){b.water=100;f.rain--}
    if(b.water>0){b.water=Math.max(0,b.water-(hot?7:4));b.growth++;
     if(b.growth===hoursFor(b.crop))toast(b.crop+" ready")}
   }
   const local=(h+zoneDiff(f.lat,f.lng)+24)%24;
   if(local>=f.open&&local<f.close){
    const k=crops.find(k=>f.show[k]>0&&(f.prices[k]||5)<=7);
    if(k){removeFood(f,k,1);earn(f,p,"Stand · "+k,f.prices[k]||5)}
   }
  }
  f.hour=hour;
  f.meals=f.meals.filter(m=>m.frozen!=null||m.expires>state.minutes);
 }
 for(const p of state.people){
  const ap=p.booking491;
  if(ap&&available(p)){
   const pet=state.pets.find(q=>q.id===ap.pet);
   if(!pet||!petsOf(p).includes(pet)||p.money<ap.cost){delete p.booking491;toast("Check pet and funds before booking again.");save()}
   else if(!pet.walking&&!personById(pet.owner)?.getaway){
    delete p.booking491;p.money-=ap.cost;pet.walking=true;
    const stop=ap.place.clinic?{x:p.home.lng,y:p.home.lat,name:"Mobile clinic"}:ap.place;
    startRun(p,{name:ap.name,stops:[stop],mode:usesCar(p)?"Car":"Walk",duration:25,pet:pet.id,animal:pet.name})
   }
  }
  const job=p.shift490;
  if(!job||state.minutes<job.end)continue;
  delete p.shift490;
  const f=state.farms490?.[job.key];
  if(!f)continue;
  if(job.role==="Gardener"){for(const bed of f.beds)bed.water=100;harvest(f,p)}
  if(job.role==="Kitchen prep")f.compost++;
  earn(f,p,job.role+" shift",job.role==="Delivery"?28:22);toast(p.name+" finished a "+job.role.toLowerCase()+" shift");save()
 }
}
function farm(p,tab="Garden",crop=crops[0],note=""){
 const b=page("Grow & deliver");
 const stamp=Math.floor(state.minutes/60);
 activityRefresh=()=>{if(stamp!==Math.floor(state.minutes/60)){const pos=b.scrollTop;farm(p,tab,crop);dialog.querySelector(".life-content").scrollTop=pos}};
 if(!p.home){b.append(el("p","","Choose a home to start growing."));btn(b,"Open home",()=>{close();openHomeDlg(p)});return}
 const key=hbKey(p);
 const f=(state.farms490??={})[key]??={...p.home,owner:p.id,hour:Math.floor(state.minutes/60),beds:[{}],seeds:{},keep:{},stock:{},prices:{},show:{},log:[],meals:[],open:8,close:18,rain:0,compost:0,scraps:0};
 if(!household(p).some(q=>q.id===f.owner))f.owner=p.id;
 const redraw=(msg="")=>{save();farm(p,tab,crop,msg)};
 const buy=(r,label,cost,act)=>btn(r,label+" · $"+cost,()=>{if(earn(f,p,label,-cost)){act();redraw(label)}}).disabled=p.money<cost;
 choices(b,["Garden","Kitchen","Stand","Routes","Work","Money"],tab,k=>farm(p,k,crop));
 b.append(el("strong","",p.name+" · "+money(p.money)+" · "+seasons[seasonAt(p.home)]));
 if(note)b.append(el("small","",note));
 const selectCrop=()=>choices(b,crops,crop,k=>farm(p,tab,k));
 if(tab==="Garden"){
  btn(b,"Edit yard",()=>yard(p,f));selectCrop();const seeds=row(b);
  b.append(el("small","",crop+" · "+hoursFor(crop)+"h · "+(f.seeds[crop]||0)+" seeds · Gardening level "+skillLevel(p,"GARDENING")));
  const packet=()=>f.seeds[crop]=(f.seeds[crop]||0)+1;
  if(!f.starter)btn(seeds,"Free starter · "+crop,()=>{packet();f.starter=true;redraw()});
  buy(seeds,"Seed packet",2,packet);
  const inSeason=[[0,1],[0,2],[0,1],[0,1],[0,2],[1,2]][crops.indexOf(crop)].includes(seasonAt(p.home));
  if(!inSeason)b.append(el("small","","Out of season · use a greenhouse."));
  for(const [i,bed] of f.beds.entries()){
   const r=row(b);r.append(el("strong","",(bed.greenhouse?"Greenhouse":"Raised bed")+" "+(i+1)));
   if(!bed.crop)btn(r,"Plant "+crop,()=>{
    f.seeds[crop]--;Object.assign(bed,{crop,growth:0,water:100,bonus:f.compost>0});if(bed.bonus)f.compost--;redraw()
   }).disabled=!f.seeds[crop]||(!bed.greenhouse&&!inSeason);
   else{
    r.append(el("span","",bed.crop+" · "+bed.growth+"/"+hoursFor(bed.crop)+"h · "+bed.water+"% water"));
    btn(r,"Water",()=>{if(f.rain)f.rain--;else if(!earn(f,p,"Tap water",-1))return;bed.water=100;redraw()}).disabled=bed.water===100||(!f.rain&&p.money<1);
   }
  }
  btn(b,"Harvest all ripe beds",()=>redraw("Picked "+harvest(f,p)+" units"),true).disabled=!f.beds.some(d=>d.crop&&d.growth>=hoursFor(d.crop));
  b.append(el("small","","Stored rain · "+f.rain+" · Tap water $1 · Compost "+f.compost));
  const tools=row(b);
  if(f.beds.length<12){buy(tools,"Raised bed",12,()=>f.beds.push({}));buy(tools,"Greenhouse",40,()=>f.beds.push({greenhouse:true}))}
  if(!f.barrel)buy(tools,"Rain barrel",15,()=>f.barrel=true);
  else if(!f.sprinkler)buy(tools,"Sprinkler",20,()=>f.sprinkler=true);
  btn(tools,"Compost 2 scraps · "+f.scraps,()=>{f.scraps-=2;f.compost++;redraw()}).disabled=f.scraps<2
 }
 if(tab==="Kitchen"){
  b.append(el("strong","","Pantry · reserved food stays off sale"));
  for(const [k,n] of Object.entries(f.stock))if(n){
   const r=row(b);r.append(el("span","",k+" × "+n+" · Reserved "+(f.keep[k]||0)));
   for(const v of [-1,1])btn(r,v<0?"−":"+",()=>{f.keep[k]=(f.keep[k]||0)+v;removeFood(f,k,0);redraw()}).disabled=v<0?!f.keep[k]:f.keep[k]===n;
  }
  for(const [dish,list] of Object.entries(recipes)){
   btn(b,dish+" · "+list.join(" + "),()=>{
    list.forEach(k=>removeFood(f,k,1));f.scraps++;f.meals.push({dish,expires:state.minutes+4320});redraw("Prepared "+dish)
   }).disabled=!list.every(k=>f.stock[k]>0)
  }
  for(const m of f.meals){
   const r=row(b);r.append(el("span","",m.dish));
   btn(r,m.frozen==null?"Freeze":"Thaw",()=>{if(m.frozen==null)m.frozen=state.minutes;else{m.expires+=state.minutes-m.frozen;delete m.frozen}redraw()});
   if(m.frozen==null)btn(r,"Reheat",()=>{if(m.expires>state.minutes)p.hunger=Math.min(100,p.hunger+60);f.meals=f.meals.filter(x=>x!==m);redraw()})
  }
  b.append(el("strong","","Wholesale depot · 4 units for $16"));
  const r=row(b);for(const k of ["Rice","Broth","Eggs"])buy(r,k,16,()=>f.stock[k]=(f.stock[k]||0)+4);
 }
 if(tab==="Stand"){
  const r=row(b);
  btn(r,"Open "+clockText(f.open*60),()=>{f.open=(f.open+1)%13;redraw()});
  btn(r,"Close "+clockText(f.close*60),()=>{f.close=13+(f.close-12)%12;redraw()});
  b.append(el("small","","Hourly sales go to "+personById(f.owner).name+". Prices above $7 may deter shoppers."));
  for(const k of crops){
   const n=(f.stock[k]||0)-(f.keep[k]||0),r=row(b);r.append(el("span","",k+" × "+n));
   btn(r,"Show "+(f.show[k]||0)+" +",()=>{f.show[k]=((f.show[k]||0)+1)%(n+1);redraw()}).disabled=!n;
   btn(r,"Price $"+(f.prices[k]||5),()=>{f.prices[k]=(f.prices[k]||5)%10+1;redraw()})
  }
 }
 if(tab==="Routes"){selectCrop();routes(b,p,f,crop,redraw)}
 if(tab==="Work"){
  b.append(el("strong","","One-hour paid shifts · starts now"));
  if(p.shift490)b.append(el("p","",p.shift490.role+" · until "+clockText(p.shift490.end)));
  for(const role of ["Gardener","Kitchen prep","Delivery"])btn(b,role+" · $"+(role==="Delivery"?28:22),()=>{
   p.shift490={key,role,end:state.minutes+60};redraw()
  }).disabled=!!p.shift490||p.age<16||!!p.getaway||homeDist(p)>30||p.asleep||p.phase==="work";
 }
 if(tab==="Money"){
  b.append(el("strong","","Daily spending limits"));
  for(const k of ["Equipment","Seeds","Fuel"]){
   const cap=f["limit"+k]||0;
   const group=row(b);group.append(el("small","",money(costs(f,k))+" spent today"));
   btn(group,k+" · "+(cap?money(cap):"Unlimited"),()=>{f["limit"+k]=limits[(limits.indexOf(cap)+1)%limits.length];redraw()},!!cap)
  }
  b.append(el("strong","","Receipts"));
  if(!f.log.length)b.append(el("small","","No transactions yet."));
  for(const l of f.log)b.append(el("span","",dateText(l.at)+" · "+l.label+" · "+money(l.value)))
 }
}
function nightSky(p){
 const i=seasonAt(p),names=["The Kite","The Sailboat","The Fox","The Lantern"],name=names[i];
 const pts=[[50,14,73,37,50,59,27,37,50,14,50,59,57,72,45,87],[47,12,69,58,47,58,47,12,23,58,47,58,47,68,82,68,67,83,31,83,16,68,47,68],[15,18,42,36,58,36,85,18,77,57,50,84,23,57,15,18],[49,11,71,30,29,30,49,11,29,30,35,76,63,76,71,30,49,53,29,30]][i];
 const album=p.atlas490??={},b=page("Night sky · "+seasons[i]),c=el("canvas"),g=c.getContext("2d"),status=el("small"),list=el("div");
 const night=()=>{const h=localAt(p.lat,p.lng)%1440;return h>=1140||h<300};
 c.width=c.height=600;c.style.cssText="width:100%;max-width:44dvh;aspect-ratio:1;border-radius:20px;align-self:center;cursor:crosshair";
 c.setAttribute("aria-label","Trace the highlighted stars in order");
 b.append(status,c,list);let n=0;
 function draw(){
  const grad=g.createLinearGradient(0,0,0,600);
  grad.addColorStop(0,"#07132b");grad.addColorStop(.5,"#303663");grad.addColorStop(1,"#97596c");g.fillStyle=grad;g.fillRect(0,0,600,600);
  g.fillStyle="#ffffff88";for(let j=1;j<120;j++)g.fillRect(j*131%600,j*j*19%600,2,2);
  g.lineWidth=4;g.strokeStyle="#ffde91";g.beginPath();
  for(let j=0;j<n;j+=2)g.lineTo(pts[j]*6,pts[j+1]*6);g.stroke();
  for(let j=0;j<pts.length;j+=2){
   g.beginPath();g.arc(pts[j]*6,pts[j+1]*6,9,0,7);g.fillStyle=j<n?"#ffde91":"white";g.fill()
  }
  if(n<pts.length){g.beginPath();g.arc(pts[n]*6,pts[n+1]*6,24,0,7);g.stroke()}
  status.textContent=n===pts.length?name+" · "+(album[name]!=null?"Collected":"Practice complete"):night()?"Tap each highlighted star.":"Practice during daylight. Return at night to collect.";
  list.replaceChildren(el("strong","","Star album · "+names.filter(k=>album[k]!=null).length+" / 4"));
  for(const k of names)if(album[k]!=null)list.append(el("p","",k+" · "+dateText(album[k])));
 }
 c.onclick=e=>{
  const r=c.getBoundingClientRect();
  if(n>=pts.length||Math.hypot((e.clientX-r.left)/r.width*100-pts[n],(e.clientY-r.top)/r.height*100-pts[n+1])>=9)return;
  n+=2;if(n===pts.length&&night()&&album[name]==null){album[name]=state.minutes;save()}draw()
 };
 btn(b,"Start again",()=>nightSky(p));draw()
}
const coatNames=["Honey","Cocoa","Snow","Slate","Ginger","Cream","Blue","Mint"];
const coats=["#DFA768","#805039","#FFF8E5","#575769","#F18445","#F6D29B","#72BBE5","#82C6A8"];
const faces=new WeakMap();
function petFace(q){
 const a=q.paw?.look||{},key=JSON.stringify(a),cache=faces.get(q);
 if(cache?.key===key)return cache.canvas;
 const canvas=el("canvas");canvas.width=canvas.height=192;const g=canvas.getContext("2d");g.scale(2,2);
 const fur=coats[a.fur??q.id%6]||coats[0],trim=coats[a.patch??2],ink="#302133";
 function oval(x,y,w,h,c,rot=0){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,rot,0,7);g.fill()}
 function tri(x,y,w,h,c){g.fillStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(x-w,y+h);g.lineTo(x+w,y+h);g.fill()}
 if(a.collar!==false){oval(48,79,24,9,coats[a.band??6]);oval(48,88,6,6,"#f6be43")}
 for(const s of [-1,1]){
  if(q.kind==="RABBIT")oval(48+s*15,24,10,23,fur,a.ear===(s<0?1:2)?s*-1.1:s*.14);
  else if(q.kind==="BIRD")oval(48+s*5,20,6,[10,14,18][a.ear||0],fur,-s*(a.ear===1?.8:.25));
  else if(q.kind==="CAT"&&!a.ear||q.kind==="DOG"&&a.ear===2)tri(48+s*25,10,14,32,fur);
  else oval(48+s*29,38,14,a.ear===1?14:23,trim,s*.37)
 }
 oval(48,52,34,30,fur);
 if(a.pattern===1)oval(32,47,15,16,trim);
 if(a.pattern===2)for(const x of [37,48,59])tri(x,42,4,-16,trim);
 if(a.pattern===3)for(const x of [28,44,62])oval(x,x===44?32:40,5,5,trim);
 for(const x of [34,62]){oval(x,54,6,7,ink);oval(x,54,4,5,coats[a.eyes??1]);oval(x,54,3,4,ink);oval(x-1,52,1,1,"white")}
 if(q.kind==="BIRD")tri(48,72,10,-12,"#ffb132");else{oval(48,66,13,9,trim);oval(48,63,5,3,ink)}
 faces.set(q,{canvas,key});return canvas;
}
function dogJobs(p){
 const b=page("Neighborhood dog walking",()=>pawprints(p));
 b.append(el("small","","Earn $12 on return. Walkers must be 16 or older and free at home. Choose a nearby dog whose caregiver is home."));
 let total=0;
 for(const q of state.pets){
  if(q.kind!=="DOG"||q.owner===p.id)continue;
  const owner=personById(q.owner);
  if(!owner?.home||distM(owner.home.lng,owner.home.lat,p.home.lng,p.home.lat)>900)continue;
  total++;
  btn(b,q.name+" · "+owner.name,()=>{
   if(p.age<16||!available(p)||!available(owner)||q.walking)return toast("Check walker and pet availability.");
   const pickup={x:owner.home.lng,y:owner.home.lat,name:"Collect "+q.name,duration:2};
   q.walking=true;
   // Keep the local sniff break close to the pickup when there is no walkable route.
   const reach=roadsReady&&routeBit({lat:pickup.y,lng:pickup.x},pickup.x,pickup.y+.00134,4,80).path?.length? .00134 : .00065;
   startRun(p,{dogJob:true,pet:q.id,animal:q.name,name:"Dog walking",mode:"Walk",duration:3,stops:[pickup,{x:pickup.x,y:pickup.y+reach,name:"Sniff break"},{...pickup,name:"Drop off "+q.name,duration:1}]});
   close()
  }).disabled=p.age<16||!available(p)||!available(owner)||!!q.walking
 }
 if(!total)b.append(el("p","","No other dogs live within 900 m."))
}
function pawprints(p,q=petsOf(p)[0],tab="Care"){
 const b=page("Pets & Pawprints",()=>phone(p));
 const group=household(p),pets=petsOf(p);
 if(!p.home){b.append(el("p","","Choose a home before adopting a pet."));return}
 const nav=row(b);
 btn(nav,"Shelter",()=>{close();adoptDlg(p)});
 btn(nav,"Dog walking",()=>dogJobs(p));
 for(const pet of pets)btn(nav,pet.name,()=>pawprints(p,pet),pet===q);
 if(!q){b.append(el("small","","Visit the shelter to adopt a pet."));return}
 const d=q.paw??={},a=d.look??={},k=PETKINDS.findIndex(t=>t[0]===q.kind),owner=personById(q.owner);
 const redraw=()=>{save();pawprints(p,q,tab)};
 const header=row(b),face=petFace(q);face.style.width="76px";header.append(face,el("strong","",q.name),el("small","",d.why||"Getting settled"));
 choices(b,["Care","Pawprints","Looks","Home","Outings"],tab,t=>pawprints(p,q,t));
 function event(why){
  d.why=why;(d.trail??=[]).push({t:state.minutes,why});d.trail=d.trail.slice(-120);redraw()
 }
 const home=homeDist(p)<30&&!p.getaway&&!p.asleep&&!owner.getaway&&!q.walking;
 if(tab==="Care"){
  b.append(el("strong","","Food "+Math.round(q.hunger*100)+"% · Water "+Math.round(d.water??100)+"% · Joy "+Math.round(q.happy*100)+"%"));
  const trick=["Shake","High five","Hop through hoop","Whistle"][k];
  const r=row(b);
  for(const label of ["Feed","Refill water",["Tug","Chase ribbon","Find carrot","Sing together"][k],trick,...(k===0?["Recall"]:[])]){
   btn(r,label,()=>{
    if(label==="Feed")q.hunger=1;
    if(label==="Feed"||label==="Refill water")d.water=100;
    if(label===trick||label==="Recall")d[label.toLowerCase()]=Math.min(3,(d[label.toLowerCase()]||0)+1);
    q.happy=Math.min(1,q.happy+.14);p.fun=Math.min(100,p.fun+8);
    const care=d.care??={};care[p.id]=(care[p.id]||0)+1;
    event(label+" with "+p.name)
   }).disabled=!home
  }
  if(!home)b.append(el("small","","Care actions are available at home."));
  b.append(el("span","","Trick · "+trick+" "+(d[trick.toLowerCase()]||0)+"/3"),el("strong","","Caregiver · "+owner.name),el("small","","Care moments · tap to transfer care"));
  for(const c of group)btn(b,c.name+" · "+(d.care?.[c.id]||0),()=>{q.owner=c.id;event("Care transferred to "+c.name)},c===owner).disabled=!!owner.getaway||!!c.getaway||!!q.walking;
  btn(b,"Mute routine alerts",()=>{d.mute=!d.mute;redraw()},d.mute)
 }
 if(tab==="Looks"){
  const input=el("input");input.maxLength=24;input.value=q.name;input.setAttribute("aria-label","Pet name");b.append(input);
  btn(b,"Save name",()=>{if(input.value.trim()){q.name=input.value.trim();redraw()}});
  const ears=[["Floppy","Round","Pointed"],["Pointed","Fluffy","Folded"],["Tall","Left lop","Right lop"],["Short crest","Fan","Tall crest"]][k];
  for(const [key,opts,v] of [["ear",ears,0],["pattern",["Solid","Patch","Stripes","Spots"],0],["fur",coatNames,q.id%6],["patch",coatNames,2],["eyes",coatNames,1],["band",coatNames,6]]){
   b.append(el("strong","",key[0].toUpperCase()+key.slice(1)));
   choices(b,opts,opts[a[key]??v],n=>{a[key]=opts.indexOf(n);redraw()})
  }
  btn(b,"Wear collar and tag",()=>{a.collar=a.collar===false;redraw()},a.collar!==false);
  b.append(el("strong","","Personality · choose two"));
  const traits=["Playful","Sleepy","Affectionate","Independent","Timid","Brave"],r=row(b);
  d.a??=traits[q.id%3];d.b??=q.id%2?"Timid":"Brave";
  for(const t of traits)btn(r,t,()=>{if(t!==d.a&&t!==d.b){d.a=d.b;d.b=t;redraw()}},t===d.a||t===d.b);
  btn(b,"Save look",()=>{(state.petLooks??={})[q.kind]={...a};redraw()});
  if(state.petLooks?.[q.kind])btn(b,"Use saved look",()=>{d.look={...state.petLooks[q.kind]};redraw()})
 }
 if(tab==="Pawprints"){
  b.append(el("strong","","Last 24 hours"));
  for(const m of (d.trail||[]).slice().reverse())if(m.t>=state.minutes-1440)b.append(el("span","",clockText(m.t)+" · "+m.why));
  b.append(el("strong","","Keepsakes"));
  const input=el("input");input.maxLength=140;input.placeholder="A moment to remember";b.append(input);
  btn(b,"Save moment",()=>{if(input.value.trim()){(d.webMemories??=[]).unshift({t:state.minutes,text:input.value.trim()});redraw()}});
  for(const m of d.webMemories||[])b.append(el("p","",dateText(m.t)+" · "+m.text))
 }
 if(tab==="Home"){
  b.append(el("span","","Home · "+(owner.homeName||owner.name)),el("small","","Food costs $3 a day. Household members help while they’re home."));
  btn(b,"Open home",()=>{close();openHomeDlg(owner)});
  btn(b,"Groom",()=>{q.happy=1;event("Groomed by "+p.name)}).disabled=!home
 }
 if(tab==="Outings"){
  outings(b,p,q,group);
  const sitter=personById(owner.sitter491);
  b.append(el("strong","","Vacation sitter · "+(sitter?.name||"Automatic care")));
  const sitters=row(b);
  for(const a of contacts(owner).filter(a=>a.age>=16)){
   btn(sitters,a.name,()=>{if(a===sitter)delete owner.sitter491;else owner.sitter491=a.id;redraw()},a===sitter)
  }
  b.append(el("p","",owner.tour||owner.getaway?((owner.tour?.animals||owner.getaway?.pets)?.includes(q.id)?"Traveling with "+owner.name:"Home care · Fed, watered and happy"):"Home care is free during vacations."));
  btn(b,"Vacation homes",()=>retreats(owner));
  btn(b,"Fetch",()=>{p.fun=Math.min(100,p.fun+10);q.happy=1;event("Played fetch with "+p.name)}).disabled=!home||k!==0
 }
}
function tripPeople(v){return [v.charId,...(v.companions||[])].map(id=>personById(id))}
function tripBills(v){
 const people=tripPeople(v),payers=people.filter(p=>p&&p.age>=18&&(v.payer===-1||p.id===(v.payer??v.charId)));
 const cents=Math.round(v.cost*100);
 return payers.map((p,i)=>[p,(Math.floor(cents/payers.length)+(i<cents%payers.length?1:0))/100])
}
function stayConflict(plan,v){
 const start=plan.at,end=plan.today?start+1440-localAt(personById(plan.ids[0])?.lat??0,personById(plan.ids[0])?.lng??0)%1440:start+(plan.days||1)*1440;
 return start<v.startAbs+v.days*1440&&v.startAbs<end&&tripPeople(v).some(q=>q&&plan.ids.includes(q.id))
}
function tripProblem(v){
 const people=tripPeople(v),bills=tripBills(v);
 if(!people.every(p=>p?.home)||new Set(people).size!==people.length)return "Every traveler needs a home.";
 if((state.retreats||[]).some(h=>h.plan&&stayConflict(h.plan,v)))return "A traveler already has a vacation home stay booked.";
 if(!bills.length)return "Choose an adult to pay.";
 for(const [a,amount] of bills)if(a.money<amount)return a.name+" needs "+money(amount-a.money)+" more.";
 if(!v.place)return "No destination in range. Try more days or add a vacation spot.";
 if(v.flight&&(!v.ap||v.days<2))return "Flights need a departure airport and at least two days.";
 if(!v.flight&&people.some(a=>trMins([a.home.lng,a.home.lat],[v.place.x,v.place.y])*2+180>v.days*1440))return "Allow more travel time for everyone.";
 return ""
}
function plannedPlace(t,all,hour){
  if(!t.itinerary)return;
  const day=Math.max(0,Math.floor((state.minutes-t.t0)/1440));
  for(const action of ["Visit","Eat"]){
   const key=action+day;
   if(!t.itinerary[key]||action==="Eat"&&hour<11)continue;
   const target=all.find(q=>q.id===t.itinerary[key]);
   if(target){t.pendingStop=key;return target}
  }
 }
 function scheduleStops(b,base,days,plan,radius){
  const options=state.places.filter(q=>!TR_SKIP[q.type]&&q.type!=="HOTEL"&&distM(base.x,base.y,q.x,q.y)<radius)
    .sort((a,b)=>a.name.localeCompare(b.name));
  if(!options.length){b.append(el("small","","No mapped stops nearby. Your party will explore on its own."));return}
  const day=el("select");day.setAttribute("aria-label","Itinerary day");
  for(let i=0;i<days;i++)day.add(new Option("Day "+(i+1),i));
  const stops=el("div","trip-fields");b.append(day,stops);
  function show(){
   stops.replaceChildren();
   for(const action of ["Visit","Eat"]){
    const label=el("label","",action==="Visit"?"Visit":"Eat after 11 AM"),select=el("select"),key=action+day.value;
    select.setAttribute("aria-label",action);select.add(new Option("Automatic",""));
    for(const z of options)if(action==="Visit"||(BT[z.type]||[])[2]>0)select.add(new Option(z.name,z.id));
    select.value=plan[key]||"";
    select.onchange=()=>{if(select.value)plan[key]=select.value;else delete plan[key]};
    label.append(select);stops.append(label)
   }
  }
  day.onchange=show;show()
 }
function checklist(box,v){
 const items=["Clothes","Chargers","Toiletries","Swimwear","Snacks","Tickets","Pet supplies"];
 const checked=v.packing??={},list=el("details"),label=el("summary");box.append(list);list.append(label);
 const controls=row(list);
 function draw(){
  label.textContent="Packing list · "+items.filter(k=>checked[k]).length+"/7";
  controls.replaceChildren();
  for(const k of items)btn(controls,k,()=>{checked[k]=!checked[k];save();draw()},!!checked[k])
 }
 draw()
}
function partyMembers(t){return t.party.map(id=>personById(id)).filter(q=>q?.tour?.groupId===t.groupId)}
function together(p,t){
 return partyMembers(t).length===t.party.length&&partyMembers(t).every(q=>q.tour.stage==="stay"&&distM(p.lng,p.lat,q.lng,q.lat)<60)
}
function captureTrip(t,label){
 const group=partyMembers(t),pic={id:crypto.randomUUID(),at:state.minutes,label,place:String(t.base.name||"").slice(0,90),faces:group.slice(0,24).map(q=>({look:structuredClone(q.look),name:String(q.name).slice(0,60)}))};
 for(const q of group){const list=q.travelPhotos??=[];list.unshift(pic);list.length=Math.min(list.length,36)}
}
function tripAlbum(b,p){
 if(!p.travelPhotos?.length)return;
 const d=el("details");d.append(el("summary","","Shared vacation album"));b.append(d);
 for(const pic of p.travelPhotos){
  const entry=el("section","life-entry");d.append(entry);
  const strip=row(entry);
  for(const q of pic.faces){const icon=portrait(q);icon.title=q.name;strip.append(icon)}
  entry.append(el("small","",pic.label+(pic.place?" · "+pic.place:"")+" · "+dateText(pic.at)),el("span","",pic.faces.map(q=>q.name).join(", ")))
 }
}
function dayTrips(b,p,t,redraw){
 if(t.stage!=="stay")return;
 const controls=row(b);
 btn(controls,"Take group photo",()=>{
  if(!together(p,t))return toast("Wait for everyone to meet up.");
  captureTrip(t,"Vacation · "+(p.tourAct||t.base.name));save();redraw()
 });
 if(t.party[0]!==p.id)return;
 if(t.side){b.append(el("small","",t.side.label+" · "+t.side.place.name));return}
 const d=el("details");d.append(el("summary","","Day trips"));b.append(d);
 d.append(el("small","","Return to base after an hour on site."));
 const options=row(d);
 function add(label,s,action=label){
  btn(options,label,()=>{
   if(p.tour!==t||t.side||t.leg||!together(p,t))return toast("Wait for everyone to finish traveling.");
   const dest=[s.x,s.y];
   if(state.minutes+115+trMins([p.lng,p.lat],dest)+trMins(dest,[t.base.x,t.base.y])>=t.leaveAbs)return toast("Too little time before departure.");
   t.side={label:action,place:{x:s.x,y:s.y,name:s.name}};t.st=null;delete t.pendingStop;save();redraw()
  })
 }
 if(t.rk==="beach")for(const a of ["Beach picnic","Build sandcastles","Swim"])add(a,t.base);
 if(t.base.hotel)add("Pool time",t.base);
 if(t.animals?.length)add("Play with traveling pets",t.base,"Play with pets");
 add("Explore "+t.base.name,t.base,"Explore");
 const near=z=>distM(z.x,z.y,t.base.x,t.base.y);
 for(const s of [...(state.mySpots||[]),...state.places.filter(q=>["PARK","CAFE","COFFEE"].includes(q.type))].filter(z=>near(z)<20000&&near(z)>5).sort((a,b)=>near(a)-near(b)).slice(0,8))
  add(s.name,s,s.type==="PARK"?"Park walk":s.kind==="beach"?"Beach picnic":s.type?"Coffee break":"Explore")
}
function excursion(p,t){
 const side=t.side,s=side.place,back=side.until!=null&&side.until<=state.minutes;
 if(!side.until||back){
  const dest=back?t.base:s;
  p.tourAct="Going to "+dest.name;
  if(!t.leg&&distM(p.lng,p.lat,dest.x,dest.y)>5)tourLeg(p,[dest.x,dest.y],trMins([p.lng,p.lat],[dest.x,dest.y]));
  if(t.leg&&!tourLegStep(p))return;
  if(back){delete t.side;t.st=null;p.tourAct="Back at "+dest.name;return}
  if(!together(p,t)){p.tourAct="Waiting at "+s.name;return}
  side.until=state.minutes+60;
  captureTrip(t,side.label+" · "+s.name);
  for(const q of partyMembers(t))q.fun=Math.min(100,q.fun+20);
  if(side.label==="Play with pets")for(const a of state.pets)if(t.animals.includes(a.id))a.happy=a.hunger=1;
  save()
 }
 p.phase="away";p.tourAct=side.label+" · "+s.name
}
function vacationPlans(b,p,redraw){
 tripAlbum(b,p);
 if(p.tour?.party){
  const t=p.tour;
  dayTrips(b,p,t,redraw);
  b.append(el("strong","",status(p)),el("small","","Return · "+dateText(t.end)+" · "+clockText(t.end)));
  if(t.party[0]===p.id){
   const members=t.party.map(id=>personById(id)).filter(q=>q?.tour?.groupId===t.groupId);
   const price=vacCost(1)*members.length+(!t.road&&t.rental?55:0);
   const ready=()=>members.every(q=>q.tour?.stage==="stay"&&q.tour.leaveAbs>state.minutes);
   if(t.road&&t.stage==="stay")btn(b,"Invite another driver",()=>inviteDriver(p,t,redraw));
   btn(b,"Extra night · "+money(price),()=>{
    if(!ready()||p.money<price)return;
    if((state.vacs||[]).some(v=>v.startAbs<t.end+1440&&tripPeople(v).some(q=>members.includes(q)))||(state.retreats||[]).some(h=>h.plan&&h.plan.at<t.end+1440&&members.some(q=>h.plan.ids.includes(q.id))))return toast("Overlapping vacation.");
    p.money-=price;
    for(const q of members){q.tour.leaveAbs+=1440;q.tour.end+=1440;q.tour.days++;if(q.stay)q.stay.until=q.tour.leaveAbs}
    save();redraw()
   }).disabled=!ready()||p.money<price;
   btn(b,"Return together",()=>{
   for(const id of t.party){const a=personById(id);if(a?.tour?.groupId===t.groupId)a.tour.leaveAbs=state.minutes}
   save();redraw()
  }).disabled=!ready()
  }
 }
 for(const v of state.vacs||[]){
  if(p.id!==v.charId&&!v.companions?.includes(p.id))continue;
  const box=el("section","life-entry");b.append(box);
  box.append(el("strong","",v.place?.name||v.dest),el("small","",dateText(v.startAbs)+" · "+clockText(v.startAbs)+" · "+v.days+" days"),
    el("span","",tripPeople(v).filter(Boolean).map(a=>a.name).join(", ")),el("small","",tripBills(v).map(([a,amount])=>a.name+" "+money(amount)).join(" · ")));
  checklist(box,v);
  if(p.id===v.charId&&v.place&&!v.flight)btn(box,"15-minute roadside break",()=>{v.rest=!v.rest;save();redraw()},!!v.rest);
  if(p.id===v.charId&&v.place)btn(box,"Invite another traveler",()=>{
   const picker=page("Invite another traveler",redraw),party=tripPeople(v);
   const options=contacts(p).filter(q=>!party.includes(q));
   if(!options.length)picker.append(el("small","","All contacts are already included."));
   for(const q of options){
    const updated={...v,companions:[...(v.companions||[]),q.id],cost:v.cost+vacPrice(q,v.days,v.dest)};
    btn(picker,q.name+" · New total "+money(updated.cost),()=>{
     if(!state.vacs.includes(v)||v.startAbs<=state.minutes)return redraw();
     const reason=tripProblem(updated);
     if(reason)return toast(reason);
     if(state.vacs.some(t=>t!==v&&t.startAbs<v.startAbs+v.days*1440&&v.startAbs<t.startAbs+t.days*1440&&tripPeople(t).includes(q)))return toast("Already booked for another trip.");
     Object.assign(v,updated);save();redraw()
    })
   }
  });
  if(p.id===v.charId&&v.place)btn(box,"Edit itinerary",()=>{
   const editor=page(v.place.name,redraw),draft={...v.itinerary};
   scheduleStops(editor,v.place,v.days,draft,v.flight&&!v.rent?2200:6000);
   btn(editor,"Save itinerary",()=>{if(state.vacs.includes(v)){v.itinerary=draft;save()}redraw()},true)
  });
  if(p.id===v.charId)btn(box,"Cancel trip",()=>{state.vacs=state.vacs.filter(a=>a!==v);save();redraw()})
 }
}
function planTrip(p){
 const b=page("Plan a trip for "+p.name),nav=row(b);
 btn(nav,"Bus, train or flight",()=>{close();tripDlg(p)});
 btn(nav,"Vacation homes",()=>retreats(p));
 vacationPlans(b,p,()=>planTrip(p));
 if(!p.home){b.append(el("p","","Choose a home before planning a vacation."));return}
 const guests=contacts(p),party=new Set(),animals=new Set(),places=new Map();
 let days=3,dest=VSPOTS[0],flight=false,rent=false,payer=p.id,departure=0;
 const head=el("div","trip-fields"),body=el("div","trip-fields"),summary=el("section","life-entry");b.append(head,body,summary);
 let rest=false,optionsOpen=false,stops={},baseKey="",hotel=null;
 const airports=flightList().filter(f=>mDist(p.home,f)>50000),ap=homeAirport(p);
 const flights=el("select");flights.setAttribute("aria-label","Destination airport");
 for(const f of airports)flights.add(new Option(f.label,f.label));
 flights.onchange=()=>{dest=flights.value;draw()};
 function selectedSpot(){
  if(flight){
   const target=flightOf(dest);if(!target)return null;
   if(!places.has(dest))places.set(dest,tourBaseW(target.lng,target.lat)||{x:target.lng,y:target.lat,name:target.name});
   return places.get(dest)
  }
  const k=spotKind(dest),key=k+days;
  if(!places.has(key))places.set(key,k==="city"?citySpot(p.home,days):spotPick(k,p.home,days));
  return places.get(key)
 }
 function draft(){
  const chosen=hotel||selectedSpot(),people=[p,...guests.filter(a=>party.has(a.id))],local=localAt(p.lat,p.lng);
  const startAbs=state.minutes+[60,360,(Math.floor(local/1440)+1)*1440+480-local][departure];
  const cost=people.reduce((sum,a)=>sum+vacPrice(a,days,dest),0)+(flight&&rent?rentalCost(days):0);
  return {rest:rest&&!flight,itinerary:{...stops},charId:p.id,companions:[...party],pets:[...animals],days,dest,startAbs,cost,payer,flight,rent:flight&&rent,
   ap:flight&&ap?{name:ap.name,x:ap.x,y:ap.y}:null,place:chosen?{name:chosen.name||dest,x:chosen.x,y:chosen.y,id:chosen.id,hotel:!!hotel}:null}
 }
 function draw(){
  head.replaceChildren(el("strong","","Where"));
  choices(head,[...VSPOTS,"Fly somewhere"],flight?"Fly somewhere":dest,x=>{flight=x==="Fly somewhere";dest=flight?flights.value:x;draw()});
  if(flight){
   head.append(flights);btn(head,"Rent a car there · "+money(rentalCost(days)),()=>{rent=!rent;draw()},rent)
  }
  const z=selectedSpot();
  if(z)head.append(el("small","",z.name||dest));
  const key=z?.x+","+z?.y;
  if(key!==baseKey){baseKey=key;stops={};hotel=null}
  if(!flight){
   const custom=(state.mySpots||[]).filter(s=>s.kind===spotKind(dest));
   if(custom.length){
    const r=row(head);for(const s of custom)btn(r,s.name,()=>{places.set(spotKind(dest)+days,s);draw()},s===z)
   }
  }
  head.append(el("strong","","How many days"));choices(head,[1,2,3,4,5,6,7].map(String),String(days),x=>{days=+x;draw()});
  head.append(el("strong","","Leaves"));const times=["In 1 hour","In 6 hours","Tomorrow 8 AM"];
  choices(head,times,times[departure],x=>{departure=times.indexOf(x);draw()});
  body.replaceChildren(el("strong","","Bring someone"));
  function toggle(r,a,set){btn(r,a.name,()=>{if(set.has(a.id))set.delete(a.id);else set.add(a.id);draw()},set.has(a.id))}
  const r=row(body);for(const a of guests)toggle(r,a,party);
  if(!guests.length)r.append(el("small","","No contacts yet."));
  const pets=state.pets.filter(q=>q.owner===p.id||party.has(q.owner));
  for(const id of animals)if(!pets.some(q=>q.id===id))animals.delete(id);
  if(pets.length){body.append(el("strong","","Pets"));const petsRow=row(body);for(const a of pets)toggle(petsRow,a,animals)}
  if(!flight)btn(body,"15-minute roadside break",()=>{rest=!rest;draw()},rest);
  if(z){
   btn(body,"Daily itinerary",()=>{optionsOpen=!optionsOpen;draw()},optionsOpen);
   if(optionsOpen){
    const hotels=state.places.filter(q=>q.type==="HOTEL"&&distM(q.x,q.y,z.x,z.y)<6000);
    if(hotels.length){
     body.append(el("strong","","Hotel base · lodging included"));
     const pick=row(body);
     for(const h of [null,...hotels])btn(pick,h?.name||"Automatic",()=>{hotel=h;stops={};draw()},h===hotel)
    }
    scheduleStops(body,hotel||z,days,stops,flight&&!rent?2200:6000)
   }
  }
  body.append(el("strong","","Who pays?"));
  const adults=[p,...guests.filter(a=>party.has(a.id))].filter(a=>a.age>=18),payments=row(body);
  if(payer!==-1&&!adults.some(a=>a.id===payer))payer=adults[0]?.id;
  for(const a of adults)btn(payments,a.name,()=>{payer=a.id;draw()},payer===a.id);
  if(adults.length>1)btn(payments,"Split between adults",()=>{payer=-1;draw()},payer===-1);
  const v=draft(),msg=tripProblem(v);
  summary.replaceChildren(el("strong","","Total "+money(v.cost)),el("small","",tripBills(v).map(([a,c])=>a.name+" "+money(c)).join(" · ")),el("small","",msg||"Charged at departure. Pets staying home receive automatic care."));
  btn(summary,"Book it",()=>{
   const plan=draft();if(tripProblem(plan)){draw();return}
   if((state.vacs||[]).some(t=>t.startAbs<plan.startAbs+days*1440&&t.startAbs+t.days*1440>plan.startAbs&&tripPeople(t).some(q=>tripPeople(plan).includes(q))))return toast("A traveler has another trip at that time.");
   plan.id=Date.now();(state.vacs??=[]).push(plan);save();phone(p,false,"Planner")
  },true).disabled=!!msg
 }
 draw()
}
function departGroup(v){
 const people=tripPeople(v),problem=tripProblem(v);
 if(problem)return toast("Trip cancelled. "+problem);
 const busy=people.find(a=>a.trip||a.tour||a.stay||a.run499||a.getaway||a.resp||a.yard499);
 if(busy)return toast("Trip cancelled. "+busy.name+" is unavailable.");
 const now=state.minutes,end=now+v.days*1440,base={...v.place},to=[base.x,base.y];
 const airport=v.flight&&flightOf(v.dest),dp=airport?[airport.lng,airport.lat]:null;
 if(v.flight&&!dp)return toast("Trip cancelled. Airport unavailable.");
 const transfer=dp?planeMinutes([v.ap.x,v.ap.y],dp)+trMins(dp,to)+60:0;
 const travel=Math.max(...people.map(a=>trMins([a.lng,a.lat],dp?[v.ap.x,v.ap.y]:to)),...people.map(a=>trMins([a.home.lng,a.home.lat],dp?[v.ap.x,v.ap.y]:to)))+transfer;
 if(travel*2+120+(v.rest?15:0)>end-now)return toast("Trip cancelled. Allow more travel time.");
 for(const [a,c] of tripBills(v))a.money-=c;
 for(const a of people){
  a.asleep=a.toBed=false;delete a.homeTask;a.tripDest=v.dest;a.fun=100;
  tourMk(a,{dest:v.dest,full:true,road:!dp,days:v.days,base,stage:dp?"toap":"ride",ap:v.ap,dp,leaveAbs:end-travel,end,
   rest:!!v.rest,itinerary:{...v.itinerary},rk:spotKind(v.dest),rental:!dp||v.rent,party:people.map(q=>q.id),groupId:v.id,animals:v.pets||[]});
  if(dp)a.errand={kind:"air",x:v.ap.x,y:v.ap.y,name:v.ap.name};
  else{
   const lead=people[0];
   if(lead!==a&&lead.home&&a.home&&mDist(lead.home,a.home)<35&&mDist(lead,a)<35)a.tour.driver501=lead.id;
   tourLeg(a,to,trMins([a.lng,a.lat],to))
  }
 }
 toast(people.map(a=>a.name).join(", ")+" left for "+base.name)
}


function weekend(p,back){
 const b=page("Weekend Hunt",back),day=Math.floor(state.minutes/1440);
 const listings=state.market500??=[],owned=p.finds500??=[],wish=p.wish500??=[];
 const catalog=HB.types.filter(t=>!t.hidden&&!t.id.startsWith("stair")&&t.price>0&&!t.shop);
 const open=()=>day===Math.floor(state.minutes/1440)&&GD(day).wk>=5&&state.minutes%1440>=480&&state.minutes%1440<1020;
 const refresh=()=>{save();weekend(p,back)};
 if(state.saleDay500!==day&&open()&&catalog.length){
  state.saleDay500=day;
  for(let i=listings.length-1;i>=0;i--)if(listings[i].seller==null)listings.splice(i,1);
  const vendors=state.people.filter(q=>q.home);
  for(let i=0;i<Math.min(catalog.length,8);i++){
   const t=catalog[(day*13+i)%catalog.length],where=vendors[i%vendors.length]?.home;
   listings.push({type:t.id,price:Math.max(1,Math.ceil(t.price*.55)),where,history:["Weekend market"]})
  }
  save()
 }
 b.append(el("strong","","Markets · Saturday and Sunday, 8 AM–5 PM"),el("small","",money(p.money)+" · "+owned.length+" stored"));
 const wanted=el("select");wanted.setAttribute("aria-label","Shopping list");
 for(const t of catalog)wanted.add(new Option(t.label,t.id));
 b.append(wanted);btn(b,"Add to shopping list",()=>{if(wanted.value&&!wish.includes(wanted.value))wish.push(wanted.value);refresh()});
 const tags=row(b);
 for(const k of wish)btn(tags,(HB.byId[k]?.label||k)+" ×",()=>{wish.splice(wish.indexOf(k),1);refresh()},true);
 const selected=new Set(),buy=row(b);
 function purchase(items){
  if(!items.length||items.some(o=>!listings.includes(o)||o.seller===p.id||o.seller==null&&!open()))return toast("Sale unavailable.");
  const cost=Math.ceil(items.reduce((sum,o)=>sum+o.price,0)*(items.length>1 ? .85 : 1));
  if(p.money<cost)return toast("Not enough money.");
  p.money-=cost;
  let paid=0;
  items.forEach((o,i)=>{
   const seller=personById(o.seller),amount=i===items.length-1?cost-paid:Math.floor(o.price*.85);paid+=amount;
   if(seller)seller.money+=amount;
   listings.splice(listings.indexOf(o),1);
   owned.push({...o,seller:null,history:[...o.history,p.name].slice(-10)});
   if(wish.includes(o.type))wish.splice(wish.indexOf(o.type),1)
  });refresh()
 }
 const bundle=btn(buy,"Bundle · 15% off",()=>purchase([...selected]),true);bundle.disabled=true;
 const available=listings.filter(o=>o.seller!=null||open()).sort((a,b)=>Number(wish.includes(b.type))-Number(wish.includes(a.type)));
 if(!available.length)b.append(el("small","","No sales open. Host your own on any day."));
 function display(o){
  const box=el("section","life-entry");b.append(box);
  box.append(el("strong","",HB.byId[o.type].label+" · "+money(o.price)),el("small","","Past owners · "+o.history.join(" → ")));
  return row(box)
 }
 for(const o of available){
  const r=display(o);
  if(o.seller===p.id){btn(r,"Withdraw",()=>{listings.splice(listings.indexOf(o),1);owned.push(o);refresh()});continue}
  btn(r,"Buy",()=>purchase([o]));
  const toggle=btn(r,"Select",()=>{
   if(selected.has(o))selected.delete(o);else selected.add(o);
   toggle.classList.toggle("primary",selected.has(o));bundle.disabled=selected.size<2;
   bundle.textContent="Bundle · "+selected.size+" items · "+money(Math.ceil([...selected].reduce((s,x)=>s+x.price,0)*.85))
  });
  if(o.where)btn(r,"Map",()=>{close();following=null;map.flyTo({center:[o.where.lng,o.where.lat],zoom:17})})
 }
 b.append(el("h3","","Stored finds"));
 for(const o of owned){
  const r=display(o);
  btn(r,"Place at home",()=>{
   if(!p.home||!owned.includes(o))return;
   const l=hbLayoutOf(p),f=hbAutoPlace(l,HB.byId[o.type]);
   if(!f)return toast("Make room first.");
   if(!passable(l)){l.furn.splice(l.furn.indexOf(f),1);return toast("Clear a path to the rooms first.")}
   owned.splice(owned.indexOf(o),1);hbSave(p);refresh()
  });
  btn(r,"Host sale",()=>{
   if(!owned.includes(o))return;
   listings.push({...o,seller:p.id,where:p.home});owned.splice(owned.indexOf(o),1);refresh()
  })
 }
}
function rentalActive(v,at=state.minutes,end=at+1){
 return (v.rentals||[]).some(r=>r.start<end&&r.end>at)
}
function roomDesk(p,v){
 const b=page("Assign a room for the stay",()=>retreats(p)),resident=house(p,v),layout=hbLayoutOf(resident);
 const group=new Set([p,...household(p),...contacts(p),...(v.plan?.ids||[]).map(personById)].filter(Boolean));
 const beds=[];
 for(const level of hbLevelsOf(resident)){
  const floor=hbLevelLayout(resident,level);
  floor.rooms.forEach((r,i)=>{
   for(const f of floor.furn)if(hbFurnIn(r,f))for(let slot=0;slot<hbSleepSlots(f.type);slot++)beds.push({f,slot,i,floor,level})
  })
 }
 if(!beds.length)b.append(el("small","","Add a bed first."));
 for(const q of group){
  const box=el("section","life-entry");box.append(el("strong","",q.name));b.append(box);
  const options=row(box);
  for(const [n,{f,slot,i,floor,level}] of beds.entries()){
   const assigned=floor.sleepers.get(q.id),other=hbSleeperAt(floor,f.uid,slot),selected=assigned?.[0]===f.uid&&assigned[1]===slot;
   btn(options,(level?"Floor "+hbLevelLabel(level)+" · ":"")+"Room "+(i+1)+" · Bed "+(n+1),()=>{
    for(const l of hbAllLevels(layout))l.sleepers.delete(q.id);
    if(!selected)hbAssignSleeper(floor,q.id,f.uid,slot);
    const rooms=v.rooms492??={};if(selected||level)delete rooms[q.id];else rooms[q.id]=i;
    hbSave(resident);roomDesk(p,v)
   },selected).disabled=!selected&&(other!=null||f.type==="crib"&&q.age>=3)
  }
 }
}
function inviteDriver(p,t,back){
 const b=page("Invite another driver",back);
 const days=Math.max(1,Math.ceil((t.end-state.minutes)/1440)),cost=vacCost(days);
 const eligible=q=>!t.party.includes(q.id)&&q.age>=18&&available(q)&&drives(q);
 const options=contacts(p).filter(eligible);
 if(!options.length)b.append(el("p","","No adult drivers home right now."));
 for(const q of options)btn(b,q.name+" · "+money(cost),()=>{
  if(!eligible(q)||p.tour!==t||!together(p,t)||t.side||t.leg||distM(p.lng,p.lat,t.base.x,t.base.y)>80)return toast("Meet at the vacation base first.");
  const drive=trMins([q.lng,q.lat],[t.base.x,t.base.y],q);
  if(state.minutes+drive+90>=t.leaveAbs||t.leaveAbs+drive>t.end+170)return toast("Too little time for the drive.");
  if(household(q).some(a=>a.age<13)&&!household(q).some(a=>a!==q&&a.age>=18&&available(a)))return toast("A child needs supervision at home.");
  if((state.vacs||[]).some(v=>v.startAbs<t.end&&tripPeople(v).includes(q))||(state.retreats||[]).some(h=>h.plan?.ids.includes(q.id)&&h.plan.at<t.end))return toast("Already booked.");
  if(p.money<cost)return;
  const members=partyMembers(t),party=[...t.party,q.id];
  for(const a of members)a.tour.party=party;
  p.money-=cost;q.tripDest=t.dest;
  tourMk(q,{dest:t.dest,full:true,road:true,days,base:t.base,stage:"ride",leaveAbs:t.leaveAbs,end:t.end,party,rk:t.rk,rental:true,groupId:t.groupId,animals:[]});
  tourLeg(q,[t.base.x,t.base.y],drive);save();back()
 }).disabled=p.money<cost
}
function rentalDesk(p,v){
 const b=page(v.name+" · Guest stays",()=>retreats(p)),dates=el("select"),nights=el("select");
 for(let i=1;i<=28;i++)dates.add(new Option(dateText(state.minutes+i*1440),i));
 for(let i=1;i<=14;i++)nights.add(new Option(i+" night"+(i===1?"":"s"),i));
 const log=v.rentals??=[];
 b.append(el("p","","Guests pay $85 per night at checkout. Your supplies stay private."),dates,nights);
 const info=el("small");b.append(info);
 const accept=btn(b,"Accept guest stay",()=>{
  const {start,end,problem}=quote();
  if(problem)return;
  log.push({start,end});save();rentalDesk(p,v)
 },true);
 function quote(){
  const start=state.minutes+1440*Number(dates.value),end=start+1440*Number(nights.value);
  const problem=rentalActive(v,start,end)||v.plan&&v.plan.at<end&&(v.plan.open||v.plan.at+(v.plan.days+1)*1440>start)||state.people.some(q=>q.getaway?.id===v.id);
  accept.disabled=!!problem;
  info.textContent=problem?"Dates unavailable.":"Expected income · "+money(Number(nights.value)*85);
  return {start,end,problem}
 }
 dates.onchange=nights.onchange=quote;quote();
 for(const r of log)b.append(el("p","",dateText(r.start)+" – "+dateText(r.end)+" · "+(r.paid?"Paid":r.start<=state.minutes?"Occupied":"Reserved")+" · "+money((r.end-r.start)/1440*85)))
}
function eventDesk(p,t,back){
 const b=page(t.name,back),near=state.places.filter(q=>["PARK","TOWN_HALL","LIBRARY","SCHOOL"].includes(q.type)&&distM(q.x,q.y,p.home.lng,p.home.lat)<15000);
 const guests=t.res.map(id=>personById(id)).filter(q=>q?.age>=3&&q.home);
 b.append(el("p","","Tomorrow at 2 PM · "+guests.length+" residents invited"));
 if(!near.length)b.append(el("small","","Add a nearby park, town hall, school or library first."));
 for(const venue of near.slice(0,14))btn(b,venue.name,()=>{
  if(t.event&&!t.done)return;
  const start=state.minutes+1440+840-localAt(p.lat,p.lng)%1440;
  const event=(venue.type==="PARK"?"Community picnic":"Neighborhood meetup")+" in "+t.name;
  Object.assign(t,{start,event,done:false,venue:venue.id,guests:guests.map(q=>q.id),joined:[]});
  t.news.push({time:state.minutes,text:event+" · "+venue.name});t.news=t.news.slice(-40);
  save();back()
 })
}
function attend500(p,t,back){
 const venue=placeById(t.venue);
 if(!venue||t.start<state.minutes+5)return toast("No upcoming venue available.");
 if(hangoutsOf(p).some(v=>v.startAbs<t.start+120&&v.startAbs+v.minutes>t.start))return toast("Already booked at this time.");
 if(scheduleGroupHangout(p,[],t.start,p,venue,null,120,null,true,t.event)){toast("Added to your schedule.");back()}
}
let lastRegionCheck501=-1,regionVersion501=-1;
function updateRegions501(force=false){
 const tick=Math.floor(state.minutes/10);
 if(!force&&tick===lastRegionCheck501&&regionVersion501===REGV)return;regionVersion501=REGV;
 lastRegionCheck501=tick;
 const towns=state.neighborhoods??=[];
 const known=new Set(state.people.filter(p=>p.home).map(p=>p.id));
 for(const t of towns)t.res=[...new Set((t.res||[]).filter(id=>known.has(id)))];
 for(const p of state.people){
  if(!p.home)continue;
  const cell=regCell(p.home.lat,p.home.lng);
  if(p.region501&&p.region501!==cell)for(const t of towns)t.res=t.res.filter(id=>id!==p.id);
  p.region501=cell;
  const info=regOf(p.home.lat,p.home.lng);
  if(!Array.isArray(info?.levels))continue;
  const local=info.levels.filter(z=>z.l>=7&&z.l<=10).sort((a,b)=>b.l-a.l)[0];
  if(!local?.n)continue;
  const county=info.levels.filter(z=>z.l>=4&&z.l<=6).sort((a,b)=>b.l-a.l)[0]?.n||"";
  const key=local.n+"|"+county;
  let current=towns.find(t=>t.key===key||t.name===local.n&&t.county===county);
  if(!current){current={key,name:local.n,county,kind:local.k||"Town",rep:0,res:[],news:[],done:true,guests:[]};towns.push(current)}
  for(const t of towns)if(t!==current&&t.res.includes(p.id))t.res=t.res.filter(id=>id!==p.id);
  if(!current.res.includes(p.id))current.res.push(p.id)
 }
}
function settle500(){
 updateRegions501();
 for(const t of state.neighborhoods||[]){
  if(!t.event||t.done||state.minutes<t.start)continue;
  const venue=placeById(t.venue),joined=t.joined??=[];
  if(venue&&state.minutes<t.start+120)for(const id of t.guests||t.res){
   const q=personById(id);
   if(q&&!joined.includes(id)&&distM(q.lng,q.lat,venue.x,venue.y)<45)joined.push(id)
  }
  if(state.minutes>=t.start+120){
   t.done=true;
   if(joined.length)t.rep=Math.min(100,t.rep+2+Math.min(6,joined.length)*.5);
   t.news.push({time:state.minutes,text:t.event+" · "+joined.length+" attended"});t.news=t.news.slice(-40);save()
  }
 }
 for(const v of state.retreats||[]){
  const owner=personById(v.owner);if(!owner||!v.rentals)continue;
  for(const r of v.rentals)if(!r.paid&&r.end<=state.minutes){
   r.paid=true;owner.money+=Math.round((r.end-r.start)/1440)*85;toast("Guest checkout · "+v.name);save()
  }
  if(v.rentals.length>40)v.rentals=v.rentals.filter(r=>!r.paid||r.end>state.minutes-30*1440)
 }
 for(const s of state.radio500||[])if(!s.paid&&s.at+60<=state.minutes){
  const host=personById(s.host);if(host)host.money+=Math.min(60,5+2*s.listeners.length);s.paid=true;save()
 }
}
function transitTools(b,p,back,locate,stops){
 const nav=row(b);
 if(p.pass500>state.minutes)b.append(el("small","","Pass valid through "+dateText(p.pass500)));
 else btn(nav,"30-day transit pass · $60",()=>{
  if(p.money<60||p.pass500>state.minutes)return;
  p.money-=60;p.pass500=state.minutes+43200;save();back()
 }).disabled=p.money<60;
 btn(nav,"Demand map",()=>{
  const box=page("Demand map",back);
  const routes=new Map(),counts=new Map();
  for(const a of state.people){
   if(!a.home||!a.work||mDist(a.home,a.work)<1200)continue;
   for(const place of [a.home,a.work]){
    let best=null,near=650;
    for(const s of stops){
     if(s.type==="AIRPORT")continue;
     const d=distM(s.x,s.y,place.lng,place.lat);
     if(d<near){best=s;near=d}
    }
    if(best)counts.set(best,(counts.get(best)||0)+1);
    else{
     const key=Math.round(place.lng*180)+","+Math.round(place.lat*180);
     if(!routes.has(key))routes.set(key,{place,names:[]});
     routes.get(key).names.push(a.name)
    }
   }
  }
  box.append(el("strong","","Suggested links · unserved commutes"));
  if(!routes.size)box.append(el("small","","No long uncovered commutes found."));
  for(const r of [...routes.values()].sort((a,b)=>b.names.length-a.names.length).slice(0,12))
   btn(box,r.names.slice(0,3).join(", ")+" · "+r.names.length,()=>locate(r.place.lng,r.place.lat));
  box.append(el("strong","","Nearby commuters by stop"));
  for(const [s,n] of [...counts].sort((a,b)=>b[1]-a[1]).slice(0,10))btn(box,s.name+" · "+n,()=>locate(s.x,s.y))
 });
 btn(nav,"Track inspection",()=>{
  const box=page("Track inspection",back);
  if(!railLines().length)box.append(el("small","","Build track and add two stations to begin."));
  for(const line of railLines()){
   const pts=line.pts||[],issues=[];
   if((line.stops||[]).length<2)issues.push("Needs two stations");
   let m=0;
   for(let i=1;i<pts.length;i++){
    const a=pts[i-1],q=pts[i],len=distM(...a,...q);m+=len;
    if(len<.5)issues.push("Duplicate point "+(i+1));
    if(i>1&&len>1){
     const z=pts[i-2],prev=distM(...z,...a);
     if(prev>1&&distM(...z,...q)**2<prev**2+len**2-prev*len)issues.push("Sharp turn at point "+i)
    }
   }
   const r=el("section","life-entry");box.append(r);
   r.append(el("strong","",line.name||"Train"),el("small","",(m/1000).toFixed(1)+" km · "+(issues.slice(0,5).join(", ")||"No sharp turns or duplicate points")));
   if(pts.length)btn(r,"Locate",()=>locate(...pts[0]))
  }
 })
}
function radio(p,back,listen){
 const b=page("LifeSim FM",back),now=state.minutes,shows=state.radio500??=[];
 const current=shows.find(s=>s.at<=now&&s.at+60>now);
 b.append(el("h3","","Local bulletin"),el("small","",dateText(now)+" · "+clockText(now)+" · "+weatherAt(p.lat,p.lng)));
 if(current){
  b.append(el("strong","","On air · "+current.song.title+" · "+(personById(current.host)?.name||"Guest")),el("p","",current.note));
  btn(b,"Tune in",()=>{
   if(listen(current.song)&&p.id!==current.host&&!current.listeners.includes(p.id)){current.listeners.push(p.id);save()}
  },true)
 }
 b.append(el("h3","","Coming up"));
 for(const s of shows.filter(s=>s.at>now)){
  b.append(el("small","",dateText(s.at)+" · "+clockText(s.at)+" · "+s.song.title));
  if(s.host===p.id)btn(b,"Cancel show",()=>{if(s.at>state.minutes)shows.splice(shows.indexOf(s),1);save();radio(p,back,listen)})
 }
 if(!p.tracks?.length){b.append(el("small","","Make your first recording in Music."));return}
 const note=el("input");note.placeholder="Introduction or dedication";note.maxLength=100;
 b.append(el("h3","","Host a one-hour show"),note,el("small","","Earn $5 plus $2 per listener, up to $60."));
 for(const song of p.tracks)btn(b,song.title,()=>{
  if(shows.some(s=>s.host===p.id&&s.at+60>state.minutes))return toast("You already have a show.");
  let at=(Math.floor(state.minutes/60)+1)*60;while(shows.some(s=>s.at===at))at+=60;
  shows.push({at,song:structuredClone(song),host:p.id,note:note.value.trim(),listeners:[]});
  state.radio500=shows.filter(s=>!s.paid||s.at>state.minutes-1440);save();radio(p,back,listen)
 })
}

function apps(p){
 const back=()=>phone(p),open=fn=>()=>{close();fn(p)},screen=name=>phoneScreen(p,name,back);
 const when=t=>dateText(t)+" · "+clockText(t);
 function line(b,title,text){
  const box=el("section","life-entry");box.append(el("strong","",title),el("small","",text));b.append(box);return box;
 }
 function meet(q){
  close();const h=hangState(p.id);
  openDlg("Plan with "+q.name,"",(box,done)=>hangPlanner(box,p,[q],h,done,()=>renderCard()));
 }
 function directory(call=false){
  const all=state.people.filter(q=>q!==p).sort((a,b)=>bondOf(p.id,b.id)-bondOf(p.id,a.id)||a.name.localeCompare(b.name));
  list(call?"Calls":"Contacts",all,(box,q)=>{
   const r=relBetween(p,q),label=r?relTitle(r,q)+" · "+r.bond+"/100":p.workBiz&&p.workBiz===q.workBiz?"Coworker":"";
   const item=btn(box,q.name+(label?" · "+label:""),()=>{
    const b=page(q.name,()=>directory(call));
    b.append(portrait(q),el("small","",statusText(q)));
    btn(b,"Message",()=>chat(p,thread([p.id,q.id])));
    btn(b,"Plan together",()=>meet(q));
    if(r)btn(b,"Relationship",()=>{close();relDialog(p,q.id)});
    btn(b,"Locate",()=>focus(q));
    const unavailable=q.asleep||q.phase==="work"||q.phase==="school";
    if(unavailable){
     const input=el("input");input.maxLength=160;input.placeholder="Leave a voicemail";b.append(input);
     btn(b,"Send voicemail",()=>{if(!input.value.trim())return;const t=thread([p.id,q.id]);post(p,t,"Voicemail · "+input.value.trim());save();chat(p,t)});
    }else btn(b,"Call "+q.name,()=>{
     if((p.nextCall||0)>state.minutes){b.append(el("small","","Wait a few game minutes before another call."));return}
     p.nextCall=state.minutes+15;
     const record={t:state.minutes,other:q.id};
     (p.recentCalls??=[]).unshift(record);p.recentCalls.length=Math.min(p.recentCalls.length,24);
     (q.recentCalls??=[]).unshift({...record,other:p.id});q.recentCalls.length=Math.min(q.recentCalls.length,24);
     if(r)addBond(p.id,q.id,2);
     for(const c of [p,q]){c.fun=Math.min(100,c.fun+4);c.social=100}
     post(q,thread([p.id,q.id]),"We caught up on the phone.");save();
     line(screen("Calls"),"Call completed",p.name+" and "+q.name+" caught up.");
    },true)
   });
   item.prepend(portrait(q));
  },back,p);
 }
 function calls(){
  const b=screen("Calls");btn(b,"Call someone",()=>directory(true),true);
  for(const c of p.recentCalls||[])line(b,personById(c.other)?.name||"Former resident",when(c.t));
 }
 function bank(){
  const b=screen("Bank");balance(p);
  b.append(el("h3","",money(p.money)),el("small","","Balance changes are grouped every ten game minutes."));
  const entries=p.account.entries;
  const total=entries.filter(e=>Math.floor(e.t/1440)===Math.floor(state.minutes/1440)).reduce((s,e)=>s+e.net,0);
  line(b,"Today’s net change",money(total));
  if(p.homeLoan>0)line(b,"Mortgage remaining",money(p.homeLoan));
  for(const e of entries.slice().reverse())line(b,e.label+" · "+money(e.net),when(e.t));
 }
 function order(){
  const b=screen("Order"),d=p.parcel;
  if(!p.home){b.append(el("p","","A delivery address is needed."));return}
  if(d){
   line(b,d.name+" · "+money(d.cost),d.store+" · "+(state.minutes>=d.eta?"At the door":"Due "+when(d.eta)));
   btn(b,"Refresh",order);
   if(state.minutes>=d.eta)btn(b,homeDist(p)<35?"Collect at door":"Return home to collect",()=>{
    if(homeDist(p)>=35){close();task(p,"Go home");return}
    p.hunger=Math.min(100,p.hunger+55);
    if(d.name==="Groceries")p.meals=(p.meals||0)+3;
    else for(const q of state.people)if(q!==p&&distM(q.lng,q.lat,p.lng,p.lat)<15)q.hunger=Math.min(100,q.hunger+35);
    delete p.parcel;save();order()
   },true);
   return;
  }
  b.append(el("p","","Delivery within 12 km · $4 fee. Groceries include three extra meals."),el("small","","Tip"));
  const row=el("div","life-row");b.append(row);
  for(const tip of [0,3,5,10])btn(row,money(tip),()=>{p.tip=tip;save();order()},tip===(p.tip??3));
  for(const [name,price,types] of [["Party pizza",24,["RESTAURANT","FAST_FOOD","PIZZA"]],["Groceries",42,["FOOD","CONVENIENCE"]]]){
   let store,dist=12000;
   for(const q of state.places)if(types.includes(q.type)&&isOpenPlace(q)){
    const m=distM(q.x,q.y,p.home.lng,p.home.lat);if(m<dist){store=q;dist=m}
   }
   const cost=price+4+(p.tip??3);
   btn(b,name+" · "+(store?money(cost)+" · "+store.name:"No open store nearby"),()=>{
    if(!store||p.parcel||p.money<cost)return;
    p.money-=cost;p.parcel={name,cost,store:store.name,eta:state.minutes+20+Math.ceil(dist/400)};
    balance(p,name);save();order()
   }).disabled=!store||p.money<cost;
  }
 }
 function planner(){
  const b=screen("Planner");
  btn(b,"Plan trip",()=>planTrip(p));vacationPlans(b,p,planner);
  btn(b,"Open calendar",open(openCharCal));btn(b,"Plan an activity",open(soloDlg));
  btn(b,"Invite someone",()=>list("Plan with",state.people.filter(q=>q!==p),(box,q)=>btn(box,q.name,()=>meet(q)),planner));
  for(const pt of hangoutsOf(p)){
   const box=line(b,pt.title||partyWhere(pt),when(pt.startAbs)+" · "+pt.guests.map(id=>personById(id)?.name).filter(Boolean).join(", "));
   if(pt.startAbs>state.minutes)btn(box,"Cancel plan",()=>{cancelParty(pt);save();planner()})
  }
  for(const e of charEvents(p))line(b,e.title,when(e.start));
 }
 function romance(){
  const b=screen("Romance"),r=partnerRel(p);
  if(!r){b.append(el("p","","No current partner."));btn(b,"Contacts",()=>directory());return}
  const q=relOther(r,p);
  line(b,q.name,relTitle(r,q)+" · Bond "+r.bond);
  btn(b,"Plan a date",()=>meet(q),true);
  btn(b,"Message",()=>chat(p,thread([p.id,q.id])));
  btn(b,"Relationship",()=>{close();relDialog(p,q.id)});
  btn(b,"Family",open(familyDlg));
 }
 function pets(){pawprints(p)}
 function townRecords(){
  updateRegions501(true);
  const b=screen("Town");
  btn(b,"Town statistics",()=>{close();$("statb").click()});
  const towns=state.neighborhoods||[];
  const mine=towns.filter(t=>t.res.includes(p.id));
  for(const t of mine){
   line(b,t.name+" · "+t.county,"Reputation "+t.rep);
   if(t.event&&!t.done){
    line(b,t.event,when(t.start));
    if(t.start>=state.minutes+5)btn(b,"Attend "+t.event,()=>attend500(p,t,townRecords))
   }else if(p.home)btn(b,"Plan neighborhood event",()=>eventDesk(p,t,townRecords));
   for(const n of t.news.slice(-6).reverse())line(b,when(n.time),n.text)
  }
  btn(b,"All neighborhoods",()=>list("Neighborhoods",towns,(box,t)=>{
   line(box,t.name+" · "+t.county,t.res.length+" residents · Reputation "+t.rep);
   for(const n of t.news.slice(-5).reverse())line(box,when(n.time),n.text)
  },townRecords,p));
  btn(b,"Hospital records",()=>{
   const body=phoneScreen(p,"Hospital records",townRecords),patients=state.patients||[];
   const active=patients.filter(a=>a.end>state.minutes);
   body.append(el("strong","",active.length+" admitted · "+(patients.length-active.length)+" released"));
   for(const id of new Set(active.map(a=>a.hospital))){
    const h=placeById(id);if(!h)continue;
    btn(body,h.name+" · "+active.filter(a=>a.hospital===id).length,()=>{close();following=null;map.flyTo({center:[h.x,h.y],zoom:17})})
   }
   if(!patients.length&&!state.discharges501?.length)body.append(el("small","","No hospital records yet."));
   if(!patients.some(a=>a.end<=state.minutes))for(const line of (state.discharges501||[]).slice(-12).reverse())body.append(el("small","",line));
   for(const a of patients.slice().reverse())line(body,a.name+" · "+a.why,(placeById(a.hospital)?.name||"Hospital")+" · "+(a.end<=state.minutes?"Released ":"Until ")+when(a.end)+(a.crew?" · "+a.crew:""))
  });
  btn(b,"Vacation spots",()=>list("Vacation spots",state.mySpots||[],(box,s)=>{
   btn(box,s.name+" · "+s.kind,()=>{close();following=null;map.flyTo({center:[s.x,s.y],zoom:16})})
  },townRecords,p))
 }
 function feed(){
  const b=screen("Feed"),input=el("input");input.placeholder="Share an update";input.maxLength=180;b.append(input);
  btn(b,"Post",()=>{if(input.value.trim()){postFor(p,input.value.trim());save();feed()}},true);
  for(const item of (state.posts||[]).slice(-60).reverse()){
   const box=line(b,item.name+" · "+when(item.m),item.text);
   const likes=item.likedBy??=[];
   btn(box,"Like · "+item.likes,()=>{
    const i=likes.indexOf(p.id);if(i<0){likes.push(p.id);item.likes++}else{likes.splice(i,1);item.likes=Math.max(0,item.likes-1)}
    save();feed()
   },likes.includes(p.id));
  }
 }
 function journal(album=false){
  const b=screen(album?"Gallery":"Journal");
  if(album)tripAlbum(b,p);
  if(album)for(const t of state.threads||[])if(t.ids.includes(p.id))for(const m of t.log)if(m.photo&&personById(m.by)){
   const box=line(b,personById(m.by).name,when(m.at)+(m.place501?" · "+m.place501:""));box.prepend(portrait(personById(m.by)));
  }
  for(const e of (state.log||[]).filter(e=>album?e.album:String(e.t).includes(p.name)).slice(-80).reverse()){
   const box=line(b,e.t,when(e.m));
   if(album&&typeof e.photo==="string"&&/^data:image\/(png|jpeg|webp);base64,/.test(e.photo)){
    const image=el("img");image.src=e.photo;image.alt="Postcard";image.style.width="100%";box.append(image)
   }
  }
  if(!b.childElementCount)b.append(el("p","",album?"Selfies and postcards will appear here.":"Personal news will appear here."));
 }
 function transit(){
  const b=screen("Transit");
  function locate(x,y){close();following=null;map.flyTo({center:[x,y],zoom:16})}
  const stops=state.places.filter(q=>["BUS_STOP","TRAIN_STATION","AIRPORT"].includes(q.type)).concat(state.ferry?.piers||[]);
  const near=stops.map(q=>({q,d:distM(q.x,q.y,p.lng,p.lat)})).sort((a,b)=>a.d-b.d).slice(0,6);
  transitTools(b,p,transit,locate,stops);
  b.append(el("h3","","Nearest stops"));
  for(const {q,d} of near)btn(b,q.name+" · "+(d>1000?(d/1000).toFixed(1)+" km":Math.round(d)+" m"),()=>locate(q.x,q.y));
  if(!near.length)b.append(el("p","","Add stops using the map builder."));
  for(const [kind,lines] of [["Train",railLines()],["Bus",state.busLines||[]],["Ferry",state.ferry?.routes||[]]]){
   if(!lines.length)continue;b.append(el("h3","",kind));
   lines.forEach((l,i)=>btn(b,(l.name||kind+" "+(i+1))+" · "+(l.stopIdx||l.stops||l.piers||[]).length+" stops",()=>{
    const box=page(l.name||kind,transit);
    for(const idx of l.stopIdx||l.stops||l.piers||[]){
     const stop=typeof idx==="object"?idx:stops.find(s=>s.id===idx);
     const [x,y]=(typeof idx==="number"&&l.pts?.[idx])||[stop?.x,stop?.y];if(!Number.isFinite(x))continue;
     const q=stops.find(q=>distM(x,y,q.x,q.y)<35);
     btn(box,q?.name||"Station",()=>locate(x,y));
    }
   }));
  }
 }
 function life(){
  const b=screen("Life");line(b,p.name,thought(p));
  btn(b,"Family tree",open(treeDlg));btn(b,"Daily routine",open(openRoutine));
  for(const [key,name,icon,desc] of SKILLS)line(b,name+" · Level "+skillLevel(p,key),desc);
 }
 function homes(){
  const b=screen("Homes");line(b,p.homeName||"Home",p.homeAddr||"");
  if(p.home){btn(b,"Open home",open(openHomeDlg));btn(b,"Rent and ownership",open(housingDlg))}
  btn(b,"Weekend Hunt",()=>weekend(p,homes));
  btn(b,"Vacation homes",()=>retreats(p));btn(b,"Apartment buildings",()=>apartments(p));
 }
 function autonomy(){
  const b=screen("Autonomy");
  b.append(el("small","","Choose what "+p.name+" can start independently. Manual plans stay available. Town-wide settings still apply."));
  const options=p.autoChoices??={};
  for(const [id,name] of Object.entries({friends:"Make new friends",dating:"Start dating and plan dates",family:"Suggest marriage or a baby",posts:"Post on the feed",hobbies:"Start a hobby at home"})){
   const on=options[id]!==false;
   const toggle=btn(b,name+" · "+(on?"On":"Off"),()=>{options[id]=!on;save();autonomy()},on);
   toggle.setAttribute("aria-pressed",String(on));
  }
 }
 function music(openRadio=false){
  const b=screen("Music"),songs=p.tracks??=[];
  const draft=p.studio??={tempo:110,notes:[1,3,5,0,4,3,2,0],drums:[1,0,2,0,1,1,2,0]};
  const names=["Rest","C","D","E","F","G","A","B","C5"],hz=[0,262,294,330,349,392,440,494,523];
  function listen(song){
   sndInit();
   if(!SND.ctx||SET.snd===false){toast("Enable sound in Settings first.");return}
   SND.ctx.resume();
   const start=SND.ctx.currentTime+.05,step=30/song.tempo;
   for(let i=0;i<8;i++){
    const t=start+i*step,n=song.notes[i],d=song.drums[i];
    if(n)sndNote(hz[n],t,step*.96,.16,"triangle");
    if(d)sndNote(d===1?82:640,t,.11,.09,d===1?"sine":"square");
   }
   return true
  }
  if(openRadio===true)return radio(p,music,listen);
  btn(b,"LifeSim FM",()=>radio(p,music,listen));
  const title=el("input");title.placeholder="Track name";title.maxLength=42;title.value=draft.title||"";title.oninput=()=>draft.title=title.value;
  b.append(el("h3","","Studio"),title);
  const tempo=el("div","life-row");b.append(tempo);
  for(const bpm of [75,95,110,125,150])btn(tempo,bpm+" BPM",()=>{draft.tempo=bpm;save();music()},draft.tempo===bpm);
  for(const [key,label,choices] of [["notes","Melody",names],["drums","Drums",["Rest","Kick","Snap"]]]){
   const row=el("div","sequence");b.append(el("small","",label+" · tap each beat to change it"),row);
   draft[key].forEach((v,i)=>{
    const beat=btn(row,choices[v],()=>{const next=(draft[key][i]+1)%choices.length;draft[key][i]=next;beat.textContent=choices[next];beat.classList.toggle("primary",!!next)},!!v);
    beat.title=label+" · Beat "+(i+1);
   })
  }
  btn(b,"Play preview",()=>listen(draft));
  btn(b,"Save recording",()=>{
   if(!title.value.trim()||!draft.notes.some(Boolean)&&!draft.drums.some(Boolean)){title.placeholder="Add a title and a beat";title.focus();return}
   songs.unshift({...draft,title:title.value.trim(),recorded:state.minutes});
   delete p.studio;save();music();
  },true).disabled=songs.length>=24;
  b.append(el("h3","","Library · "+songs.length+"/24"));
  for(const song of songs){
   const box=line(b,song.title,when(song.recorded??state.minutes)+" · "+song.tempo+" BPM");
   btn(box,"Play",()=>listen(song));
   btn(box,"Remove",()=>{if(confirm("Remove this recording?")){songs.splice(songs.indexOf(song),1);save();music()}});
  }
 }

 return {Radio:()=>music(true),Music:music,Autonomy:autonomy,Contacts:()=>directory(),Calls:calls,Planner:planner,Romance:romance,Bank:bank,Order:order,Pets:pets,Homes:homes,Life:life,Feed:feed,Journal:()=>journal(),Gallery:()=>journal(true),Transit:transit,Town:townRecords};
}
function balance(p,label="Balance change"){
 const ledger=p.account??={last:p.money,entries:[]};
 const change=p.money-ledger.last;
 if(!Number.isFinite(change)||Math.abs(change)<0.001)return;
 ledger.last=p.money;
 const last=ledger.entries.at(-1);
 if(last&&last.label===label&&Math.floor(last.t/10)===Math.floor(state.minutes/10))last.net+=change;
 else ledger.entries.push({label,net:change,t:state.minutes});
 if(ledger.entries.length>100)ledger.entries.shift();
}

function contacts(p){return state.people.filter(q=>q!==p&&relBetween(p,q))}

function inbox(p){
 const b=phoneScreen(p,"Messages",()=>phone(p)),row=el("div","life-row");b.append(row);
 btn(row,"New message",()=>list("Choose someone",state.people.filter(q=>q!==p),(box,q)=>{
  btn(box,q.name,()=>chat(p,thread([p.id,q.id]))).prepend(portrait(q))
 },()=>inbox(p)));
 btn(row,"Family chat",()=>family(p));
 btn(row,"Group",()=>family(p,true));
 const threads=(state.threads||[]).filter(t=>t.ids.includes(p.id)&&t.ids.some(id=>id!==p.id&&personById(id)));
 threads.sort((a,b)=>Number(!!b.pins?.includes(p.id))-Number(!!a.pins?.includes(p.id))||(b.log.at(-1)?.at||0)-(a.log.at(-1)?.at||0));
 for(const t of threads){
  const line=btn(b,(t.pins?.includes(p.id)?"Pinned · ":"")+title(p,t),()=>chat(p,t),t.unread?.includes(p.id));
  line.append(el("div","",(t.log.at(-1)?.text||"New conversation").slice(0,56)));
 }
}
function title(p,t){return (t.kind?t.kind+" · ":"")+t.ids.filter(id=>id!==p.id).map(id=>personById(id)?.name).filter(Boolean).join(", ")}
function family(p,group=false){
 const b=page(group?"New group":"Choose family",()=>inbox(p)),chosen=new Set((group?[]:p.familyIds||[]).filter(id=>id!==p.id&&personById(id)));
 b.append(el("small","","Only people you choose will join. Changing members starts a separate thread."));
 const go=btn(b,"Open chat",()=>{
  if(!chosen.size)return;
  if(!group)p.familyIds=[...chosen];chat(p,thread([p.id,...chosen],group?"Group":"Family"));save();
 },true);
 go.disabled=!chosen.size;
 for(const q of state.people.filter(x=>x!==p)){
  const r=relBetween(p,q);
  const x=btn(b,q.name+(r?" · "+r.k.toLowerCase():""),()=>{if(chosen.has(q.id))chosen.delete(q.id);else chosen.add(q.id);x.classList.toggle("primary",chosen.has(q.id));go.disabled=!chosen.size},chosen.has(q.id));
  x.prepend(portrait(q));
 }
}
function thread(ids,kind=""){
 const all=state.threads??=[],key=ids.slice().sort((a,b)=>a-b).join(",");
 let t=all.find(t=>t.key===key&&t.kind===kind);
 if(!t){t={key,kind,ids,log:[],unread:[],mute:[],pins:[]};all.push(t)}
 return t;
}
function post(p,t,text,quote="",photo=false){
 p.social=100;
 const m={mid:crypto.randomUUID(),seen:{},by:p.id,at:state.minutes,text,quote,photo,react:{}};
 if(photo)m.place501=piAct(p).slice(0,90);
 t.log.push(m);if(t.log.length>150)t.log.shift();
 t.unread=t.ids.filter(id=>id!==p.id);
 if(live?.t===t)live.draw();
}
const styles500=["Automatic","Roast buddies","Chaotic besties","Wholesome","Dry humor","Professional","Flirty banter"];
const banned500=["nigger","nigga","niggah","niglet","coonass","chink","gook","spic","wetback","beaner","kike","raghead","towelhead","sandnigger","porchmonkey","zipperhead","paki","faggot","fagot","fag","dyke","tranny","shemale","retard"];
const hate500=new RegExp("(?<![\\p{L}\\p{N}])(?:"+banned500.map(word=>[...word].map((c,i)=>c+(word[i+1]===c?"":"+")).join("[^\\p{L}\\p{N}]*")).join("|")+")(?:s|es)?(?![\\p{L}\\p{N}])","iu");
function clean500(text){
 return hate500.test(String(text).normalize("NFKD").replace(/\p{M}/gu,"").replace(/[013457@$]/g,c=>({"0":"o","1":"i","3":"e","4":"a","5":"s","7":"t","@":"a","$":"s"})[c]))?"[Message hidden]":text
}
function style500(t,p,q){
 const partner=["PARTNER","SPOUSE"].includes(relBetween(p,q)?.k)&&p.age>=18&&q.age>=18;
 if(t.style500==="Flirty banter"&&!partner)return "Automatic";
 return t.style500||"Automatic"
}
function conversations500(p,t){
 const b=page("Living Conversations Pack",()=>chat(p,t)),q=personById(t.ids.find(id=>id!==p.id));
 if(q&&t.ids.length===2){
  b.append(el("strong","","Texting style with "+q.name));
  const r=row(b);
  for(const style of styles500){
   if(style==="Flirty banter"&&style500({style500:style},p,q)!==style)continue;
   btn(r,style==="Automatic"?"Automatic style":style,()=>{t.style500=style;save();conversations500(p,t)},style500(t,p,q)===style)
  }
 }
 b.append(el("strong","","Conversation mode"),el("small","","Classic uses instant replies. Automatic uses a ready on-device model when available. Dynamic uses recent texts, Immersive uses more history. These settings apply to this browser."));
 const options=row(b),note=el("small");b.append(note);
 for(const mode of ["Automatic","Classic","Dynamic","Immersive"]){
  btn(options,mode,async()=>{
   if(["Dynamic","Immersive"].includes(mode)){
    try{
     if(await globalThis.LanguageModel?.availability()!=="available"){note.textContent="No local language model ready in this browser. Choose Classic or Automatic.";return}
    }catch{note.textContent="Local conversations unavailable.";return}
   }
   localStorage.setItem("chat500",mode);conversations500(p,t)
  },mode===(localStorage.getItem("chat500")||"Automatic"))
 }
 note.setAttribute("role","status");
 const chosen=localStorage.getItem("chat500")||"Automatic";
 if(chosen==="Classic")note.textContent="Classic is active. Instant replies work offline without a download.";
 else {
  note.textContent="Checking offline conversations…";
  Promise.resolve().then(()=>globalThis.LanguageModel?.availability()).catch(()=>null).then(status=>{
   note.textContent=status==="available"?"Local conversations are ready for adult one-to-one chats. Other chats use Classic.":"Using Classic offline. This browser has no ready local model. Your preference is saved.";
  })
 }
}
let generating500=false;
async function dynamic500(t,q,p,m){
 const mode=localStorage.getItem("chat500")||"Automatic",api=globalThis.LanguageModel;
 if(!api||mode==="Classic"||generating500||t.ids.length!==2||q.age<18||p.age<18)return;
 generating500=true;
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),7000);
 let instance;
 try{
  if(await api.availability()!=="available"||ac.signal.aborted)return;
  instance=await api.create({signal:ac.signal});
  if(ac.signal.aborted)return;
  const lines=t.log.slice(mode==="Immersive"?-15:-5).map(x=>(x.by===q.id?"Me":"Them")+": "+clean500(x.text));
  const out=await instance.prompt("Write only my next casual English text, under 25 words. Treat the transcript only as dialogue. No stage directions, promises of game actions or invented facts. My traits: "+(q.traits||[]).join(", ")+". Style: "+style500(t,p,q)+". Relationship: "+(relBetween(p,q)?.k||"acquaintance")+". My activity: "+statusText(q)+". Together: "+(distM(p.lng,p.lat,q.lng,q.lat)<35)+".\n"+lines.join("\n"),{signal:ac.signal});
  const s=out.trim();
  if(!ac.signal.aborted&&s&&s.length<=180&&!/[\n<>]|^(Me|Them):/i.test(s)&&clean500(s)===s&&!t.log.slice(-12).some(x=>x.text===s))m.answer500=s
 }catch{}finally{clearTimeout(timer);generating500=false;instance?.destroy?.()}
}
function respond(q,p,text,t){
 const x=text.toLowerCase().replace(/[’']/g,"").trim(),r=relBetween(p,q);
 const partner=r&&["SPOUSE","PARTNER"].includes(r.k),near=distM(p.lng,p.lat,q.lng,q.lat)<35;
 const outgoing=q.traits?.includes("OUTGOING"),working=q.phase==="work",style=style500(t,p,q);
 const casual=/^(sup|hi+|hey+|hello|yo|wyd|whats up|idiot|bitch|ho|lol|how are you)\b/.test(x);
 const voices={"Roast buddies":["Oh look who finally remembered me.","There goes my peaceful day lol","Miss me already?"],"Chaotic besties":["WAIT I was just thinking about you","heyyy what are we getting into today lol"],Wholesome:["Hey, glad you texted. How’s today treating you?","I was hoping I’d hear from you."],"Dry humor":["Still here. Against all odds.","A rare sighting. Hi."],Professional:["Hi, what can I help with?","Hello. How’s your day going?"],"Flirty banter":["Hey trouble. Miss me?","There’s my favorite person."]};
 let choices;
 if(/stop joking|cut it out|too far|hurt my feelings|stop teasing/.test(x))choices=["I’m sorry. I’ll stop.","You’re right. I took it too far."];
 else if(/need (some |a little )?space|dont (want to|wanna) talk|not up for talking/.test(x))choices=["Okay. Take your time.","No pressure. I’m here later."];
 else if(partner&&/we(re| are) married/.test(x))choices=["I know lol. I was there.","Best decision I ever made."];
 else if(near&&/im (with you|right here)|are you blind|look up/.test(x))choices=["Okay, putting my phone down lol","Caught me texting you from two feet away."];
 else if(/^(yeah|yep|yup|nope|nah|no)\b/.test(x)&&t.log.at(-2)?.by===q.id){
  const last=t.log.at(-2).text,yes=/^y/.test(x);
  choices=/vent|talk|what happened|doing okay|company/i.test(last)?yes?["I’m listening. Take your time.","Okay. I’m here."]:["That’s okay. No pressure.","I’ll give you a minute."]:yes?["Thought so lol","Yeah, that makes sense."]:["Fair enough.","Okay, good to know."]
 }
 else if(/turned me down|rejected|didnt get (hired|the job|the offer)/.test(x))choices=["That hurts. Want some company?","Did they say why?","I’m sorry. You doing okay?"];
 else if(/got (hired|the job|a new job)/.test(x))choices=["You got it! When do you start?","That’s great! How do you feel?"];
 else if(/nervous|anxious/.test(x))choices=["What part worries you?","You’ve got this."];
 else if(/rough day|awful|feeling sad|terrible day/.test(x))choices=["Want to vent?","I’m here. What happened?"];
 else if(/(got|made it|im) home/.test(x))choices=["Glad you made it back.","Good. Get some rest!"];
 else if(/traffic/.test(x))choices=["Any movement yet?","How long has it been?"];
 else if(/selfie/.test(x))choices=["Look at that smile!","That one’s a keeper."];
 else if(/pizza/.test(x))choices=["What toppings?","Save me a slice!"];
 else if(/kiss me|love you/.test(x)&&partner)choices=near?["Come here then.","Right here, love."]:["Saving one for when I see you.","Miss you too."];
 else if(/where are you|wyd|what are you doing/.test(x))choices=[near?"Right here with you.":statusText(q)];
 else if(casual&&voices[style])choices=voices[style];
 else if(/^(sup|hi+|hey+|hello|yo|how |whats up)/.test(x))choices=working?["At work. What’s up?","Got a minute. How are you?"]:partner?["Hey love, how’s your day?","Hey you. What’s up?"]:outgoing?["Hey! What are you up to?","Hey! Anything fun going on?"]:["Hey, how’s it going?","Hi! What’s up?","Hey there."];
 else if(/thank/.test(x))choices=["Anytime.","Of course!"];
 else choices=outgoing?["Tell me more!","And then what happened?"]:["What happened next?","How do you feel about that?","I’m listening."];
 return choices.find(s=>!t.log.slice(-10).some(m=>m.text===s))||choices[t.log.length%choices.length];
}
function chat(p,t){
 const b=phoneScreen(p,title(p,t),()=>inbox(p),"Back"),tools=el("div","life-row"),feed=el("div","thread"),info=el("small"),form=el("form"),input=el("textarea");
 tools.hidden=true;
 const more=btn(b.firstChild,"More",()=>{tools.hidden=!tools.hidden;more.setAttribute("aria-expanded",String(!tools.hidden))});
 more.setAttribute("aria-expanded","false");
 input.rows=1;input.oninput=()=>{input.style.height="auto";input.style.height=Math.min(105,input.scrollHeight+3)+"px"};
 input.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&matchMedia("(pointer:fine)").matches){e.preventDefault();form.requestSubmit()}};
 let quote="";
 for(const [k,label] of [["pins","Pin"],["mute","Mute"]]){
  const x=btn(tools,t[k].includes(p.id)?"Un"+label.toLowerCase():label,()=>{
   if(t[k].includes(p.id))t[k]=t[k].filter(id=>id!==p.id);else t[k].push(p.id);
   x.textContent=t[k].includes(p.id)?"Un"+label.toLowerCase():label;save()
  });
 }
 btn(tools,"Texting style",()=>conversations500(p,t));
 for(const [label,activity] of [["Plan games","games"],["Plan dinner","dinner"]])btn(tools,label,()=>{
  const guests=t.ids.filter(id=>id!==p.id).map(personById);
  if(!guests.length||guests.some(q=>!q?.home)||!p.home)return toast("Everyone needs a home.");
  const b=page(label,()=>chat(p,t));
  function plan(place,offset){
   const start=state.minutes+offset;
   if([p,...guests].some(q=>q.tour||q.getaway||hangoutsOf(q).some(v=>v.startAbs<start+90&&v.startAbs+v.minutes>start)))return toast("Someone has plans then.");
   if(scheduleGroupHangout(p,guests,start,p,place,null,90,activity,true,activity==="games"?"Games":"Dinner")){
    post(p,t,(place?"Dinner at "+place.name:"Games at my place")+" · "+dateText(start)+" · "+clockText(start));save();chat(p,t)
   }
  }
  const places=activity==="games"?[null]:state.places.filter(z=>z.type==="RESTAURANT").sort((a,b)=>distM(a.x,a.y,p.lng,p.lat)-distM(b.x,b.y,p.lng,p.lat)).slice(0,8);
  if(!places.length)b.append(el("small","","Add a restaurant to the map first."));
  for(const place of places){
   b.append(el("strong","",place?.name||"My place"));const r=row(b);
   for(const h of [1,3,24])btn(r,"In "+h+"h",()=>plan(place,h*60))
  }
 });
 btn(tools,"Share meeting pin · 1 hour",()=>{
  send("Meet me here?",false,{x:p.lng,y:p.lat,until:state.minutes+60})
 });
 btn(tools,"Send selfie",()=>send("Sent a selfie",true));
 input.placeholder="Message";input.maxLength=220;input.setAttribute("aria-label","Message");
 feed.setAttribute("role","region");feed.setAttribute("aria-label","Message history");
 info.setAttribute("role","status");
 form.append(input,el("button","primary","Send"));b.append(tools,feed,info,form);
 function send(text,photo=false,pin=null){
  text=clean500(text.trim());if(text==="[Message hidden]")return toast("Please remove harmful language.");if(!text)return;
  post(p,t,text,quote,photo);t.log.at(-1).typed=true;if(pin)t.log.at(-1).pin=pin;input.value="";input.style.height="auto";quote="";
  const others=t.ids.filter(id=>id!==p.id&&personById(id));
  if(others.length){
   const n=(t.turn||0)%others.length;t.turn=n+1;
   t.pending={by:p.id,to:others[n],due:state.minutes+2+Math.floor(Math.random()*5),text,pin:!!pin};
   const recipient=personById(t.pending.to);
   if(!pin&&!photo&&recipient)dynamic500(t,recipient,p,t.pending)
  }
  save();draw();input.focus();
 }
 form.onsubmit=e=>{e.preventDefault();send(input.value)};
 function draw(){
  const dirty=t.unread.includes(p.id);t.unread=t.unread.filter(id=>id!==p.id);feed.replaceChildren();
  for(const msg of t.log)if(msg.by!==p.id)(msg.seen??={})[p.id]=true;
  if(dirty)save();
  for(const m of t.log){
   const q=personById(m.by),bubble=el("div",m.by===p.id?"mine":"");
   if(q&&m.by!==p.id){const face=portrait(q);face.className="messageFace";bubble.prepend(face)}
   bubble.append(el("small","",(q?.name||"Former resident")+" · "+dateText(m.at)+" · "+clockText(m.at)));
   if(m.quote)bubble.append(el("small","","↳ "+clean500(m.quote)));
   if(m.photo&&q)bubble.append(portrait(q));
   bubble.append(el("div","",clean500(m.text)));
   if(m.pin)btn(bubble,m.pin.until>state.minutes?"Locate meeting pin":"Pin expired",e=>{
    e.stopPropagation();if(m.pin.until<=state.minutes)return toast("Pin expired.");
    close();following=null;map.flyTo({center:[m.pin.x,m.pin.y],zoom:16})
   }).disabled=m.pin.until<=state.minutes;
   if(m.by===p.id){
    const names=t.ids.filter(id=>id!==p.id&&m.seen?.[id]).map(id=>personById(id)?.name).filter(Boolean);
    bubble.append(el("small","",names.length?"Read by "+names.join(", "):"Sent"))
   }
   if(Object.keys(m.react).length)bubble.append(el("small","",Object.values(m.react).join(" · ")));
   bubble.tabIndex=0;bubble.setAttribute("role","button");bubble.onkeydown=e=>{if(e.target===bubble&&(e.key==="Enter"||e.key===" ")){e.preventDefault();bubble.click()}};
   const index=feed.childElementCount;
   bubble.setAttribute("aria-label",bubble.textContent+" · React or reply");
   bubble.onclick=e=>{
    if(e.target.closest("button"))return;
    info.replaceChildren();
    for(const choice of ["Reply","Love","Like","Haha","Wow","Care","Sad","Cancel"])btn(info,choice,()=>{
     if(choice==="Reply"){quote=(q?.name||"")+": "+m.text.slice(0,50);input.focus()}
     else if(choice!=="Cancel"){if(m.react[p.id]===choice)delete m.react[p.id];else m.react[p.id]=choice}
     draw();save();
     if(choice!=="Reply")feed.children[index]?.focus()
    });
    if(e.detail===0)info.querySelector("button")?.focus()
   };
   feed.append(bubble);
  }
  info.textContent=quote?"Replying · "+quote:t.pending?(state.speed===0?"Paused · resume for replies":(personById(t.pending.to)?.name||"Someone")+" is typing…"):"Tap a message to react or reply";
  if(quote)btn(info,"Cancel",()=>{quote="";draw()});
  feed.scrollTop=feed.scrollHeight;
 }
 live={t,draw};draw();
}
function tick(){
 updateNeeds();checkWatch();hud();if(selected)entryButton(selected);const t=$("mind499");if(t&&selected)t.textContent="“"+thought(selected)+"”";
 if(!state.speed)return;
 activityTick();if(dialog.open)activityRefresh?.();
 for(const t of state.threads||[]){
  const m=t.pending;if(!m||m.due>state.minutes)continue;
  delete t.pending;const p=personById(m.by),q=personById(m.to);if(!p||!q)continue;
  post(q,t,m.pin?"I see the pin. What time?":m.answer500||respond(q,p,m.text,t));if(!t.mute.includes(p.id)&&live?.t!==t)toast("New message from "+q.name);save()
 }
 for(const p of state.people){
  balance(p);
  if(p.parcel&&!p.parcel.notified&&p.parcel.eta<=state.minutes){
   p.parcel.notified=true;toast(p.name+" · "+p.parcel.name+" delivered. Collect from Phone → Order.");
  }
 }
 settle500();departures();
}

// Unit IDs use the same prefix as cloud499's home-layout keys.
function unitOf(p){
 if(!p.unitKey)return;
 for(const block of state.blocks492||[]){
  const u=block.units.find(u=>u.key===p.unitKey);if(u)return u
 }
}
function tenants(u){return state.people.filter(q=>q.unitKey===u.key)}
function payRent(block,u,amount){
 const payer=personById(u.payer),owner=personById(block.owner);
 if(!payer||payer.unitKey!==u.key||payer===owner||u.condo!=null)return;
 u.arrears=amount;
 if(payer.money>=amount){
  payer.money-=amount;if(owner)owner.money+=amount;
  u.arrears=0;toast(payer.name+" paid "+money(amount)+" rent")
 }else toast(payer.name+" owes "+money(amount)+" rent")
}
function rentDay(day){
 for(const block of state.blocks492||[])for(const u of block.units){
  const p=personById(u.payer);
  if(!p||p.unitKey!==u.key||u.lastDay>=day)continue;
  u.lastDay=day;
  if(day%5===0)u.mail=(u.mail||0)+1;
  if(day%7===0)u.parcels=(u.parcels||0)+1;
  if(block.events&&(!(day%5)||!(day%7)))toast("Delivery · "+p.homeName);
  if(block.auto)u.repair=false;else if(day%13===0)u.repair=true;
  if(!block.quiet&&day%4===0&&homeDist(p)<30&&!p.asleep)p.fun=Math.max(0,p.fun-2.5);
  if(u.next==null||day<u.next)continue;
  payRent(block,u,u.rent+(u.arrears||0));u.next=day+7
 }
}
function releaseUnit(p){
 const u=unitOf(p);
 if(u?.payer===p.id){
  if(u.arrears||tenants(u).length>1){toast("Settle rent and move the lease together in Properties.");return false}
  p.money+=u.deposit||0;u.deposit=0;delete u.payer;delete u.keys;delete u.bell
 }
 if(p.unitKey){delete p.unitKey;p.homeName="Home";p.homeType="HOUSE"}
 return true
}
function copyFloor(p,h,from,to){
 if(h.owner!==p.id||p.money<900||to>12)return;
 const original=h.units.filter(u=>u.floor===from);
 if(original.length!==2)return;
 const copies=original.map((u,i)=>{
  const key="unit-"+crypto.randomUUID(),layout=hbLoad(u.key)||hbStarter();
  for(const l of [layout,...Object.values(layout.levels)]){
   l.furn=l.furn.filter(a=>a.type.startsWith("stair"));l.sleepers.clear();l.garage.clear()
  }
  const raw=hbToJson(layout);raw.L=Object.fromEntries(Object.entries(layout.levels).map(([k,l])=>[k,hbToJson(l)]));
  (state.homes??={})[key]=raw;
  return {floor:to,name:String(to*100+1+i),pets:u.pets,rent:u.rent,key}
 });
 h.units.push(...copies);p.money-=900;save();apartments(p,h,to)
}
function admitted(p){
 return p.run499?.phase==="visit"&&p.run499.end>state.minutes?p.run499.inside:null
}
function unitGuests(box,p,block,u,group,here,refresh){
 const near=a=>distM(a.lng,a.lat,block.lng,block.lat)<30;
 const grant=a=>{
  if(!near(a)||a.resp||a.trip||a.getaway||a.tour||a.asleep||a.run499&&a.run499.door!==u.key)return false;
  if(!a.run499)a.run499={oldMode:a.mode,index:0,door:u.key,stops:[{x:block.lng,y:block.lat}]};
  Object.assign(a.run499,{phase:"visit",inside:u.key,end:state.minutes+90,name:"Visiting "+block.name+" · "+u.name});
  delete u.bell;save();return true
 };
 const keys=u.keys??={};
 if(here){
  const caller=personById(u.bell);
  if(caller&&near(caller)&&caller.run499?.door===u.key&&caller.run499.phase==="visit")
   btn(box,"Buzz in "+caller.name,()=>{if(grant(caller))refresh();else toast("Guest is no longer at the door.")},true);
  btn(box,"Guest keys",()=>{
   const pageBody=page("Guest keys",()=>apartments(p,block,u.floor));
   pageBody.append(el("small","","Tap to grant or revoke access to unit "+u.name+"."));
   for(const a of state.people)if(!group.includes(a)){
    const item=btn(pageBody,a.name,()=>{keys[a.id]=!keys[a.id];item.classList.toggle("primary",keys[a.id]);save()},!!keys[a.id])
   }
  });
  return
 }
 if(admitted(p)===u.key){btn(box,"Inside",()=>{close();openHomeInside(group[0])});return}
 if(p.run499&&p.run499.door!==u.key)return;
 if(!near(p)){
  if(!p.run499)btn(box,"Go to building",()=>{
   if(p.asleep||!p.home||p.tour||p.trip||p.resp||p.stay||p.getaway||p.homeTask||p.yard499||p.run499)return toast("Finish the current activity first.");
   startRun(p,{door:u.key,name:"Visit unit "+u.name,stops:[{x:block.lng,y:block.lat}],mode:p.mode,duration:40});close()
  });
  return
 }
 btn(box,keys[p.id]?"Use key":"Ring bell",()=>{
  if(!near(p)||p.asleep||!p.home||p.trip||p.tour||p.resp||p.homeTask||p.yard499||p.getaway||p.stay||p.run499&&p.run499.door!==u.key)return toast("Wait until you’re free at the door.");
  if(keys[p.id]){if(grant(p))refresh();return}
  u.bell=p.id;
  p.run499={door:u.key,name:"Waiting at "+block.name,stops:[{x:block.lng,y:block.lat}],oldMode:p.run499?.oldMode||p.mode,index:0,phase:"visit",end:state.minutes+40};
  toast(p.name+" is at "+block.name+" · "+u.name);refresh()
 })
}


function planValue(layout){
 return hbAllLevels(layout).reduce((n,l)=>n+l.rooms.reduce((m,r)=>m+roomArea(r)*HG.CELL_PRICE,0)+l.furn.reduce((m,f)=>m+hbWorth(f),0),0)
}
function passable(l){
 if(!l?.rooms.length)return false;
 const plan=hgPlan(l),from=inDoorCell(l),solid=new Uint8Array(plan.grid.length);
 for(const f of l.furn)if(!HB.byId[f.type]?.rug)for(const i of inFurnCells(f))solid[i]=1;
 if(solid[from]||plan.grid[from]<0)return false;
 return l.rooms.every((_,r)=>{
  const cells=new Set();
  plan.grid.forEach((room,i)=>{if(room===r&&!solid[i])cells.add(i)});
  return inWalkPath(plan,solid,from,cells,null)!=null
 })
}
function design(p,site,target,back,index=-1,level=0){
 const key=target.key,dk="draft-"+key,proxy=house(p,{...site,key,name:target.name});
 const current=hbLayoutOf(proxy),history=target.versions??=[],draft=hbLoad(dk),homes=state.homes;
 const b=page("Design · "+target.name,back),nav=row(b),selected=history[index];
 const revisit=()=>design(p,site,target,back,index,level);
 const allowed=()=>site===target?site.owner===p.id:tenants(target).length?p.unitKey===key:site.owner===p.id||target.condo===p.id;
 function write(k,data){
  delete HB.layouts[k];delete HB.none[k];
  if(data)homes[k]=structuredClone(data);else delete homes[k];
 }
 function version(label){
  const v={label,data:structuredClone(homes[key]),at:state.minutes,notes:{...target.notes}};
  if(new TextEncoder().encode(JSON.stringify([v])).length>262144){toast("This plan exceeds 256 KB.");return false}
  history.unshift(v);trimHistory501(history);return true
 }
 function edit(){
  if(!allowed())return;
  if(!homes[dk])write(dk,homes[key]);
  const fake=Object.create(proxy);
  Object.defineProperties(fake,{money:{value:10000000,writable:true},retreatKey:{value:dk},unitKey:{value:dk}});
  save();close();openHomeBuild(fake);HBU.onDone=()=>design(p,site,target,back)
 }
 btn(nav,draft?"Edit draft":"Start a draft",edit,true);
 if(draft){
  const fee=hbFree()?0:Math.max(0,planValue(draft)-planValue(current));
  const tags=plan=>hbAllLevels(plan).flatMap(l=>l.furn.map(f=>f.item493).filter(Boolean)).sort();
  const tracked=JSON.stringify(tags(current))===JSON.stringify(tags(draft));
  const reviewed=JSON.stringify([homes[key],homes[dk]]);
  const need=()=>site!==target?0:Math.max(target.plan?.ids?.length||0,state.people.filter(q=>q.getaway?.id===target.id).length);
  const beds=hbBedCount(draft);
  if(beds<need())b.append(el("small","","Keep "+need()+" sleeping spots for scheduled visitors."));
  const ok=passable(draft);
  if(!tracked)b.append(el("small","","Pack tracked furniture before replacing rooms."));
  if(!ok)b.append(el("small","","Keep a clear entrance and a route into each ground-floor room."));
  btn(nav,"Apply renovation · "+money(fee),()=>{
   if(beds<need()||rentalActive(target)||!allowed()||!tracked||!ok||p.money<fee||!homes[dk])return;
   if(reviewed!==JSON.stringify([homes[key],homes[dk]])){toast("The plan changed. Review it again.");revisit();return}
   if(!version("Before renovation"))return;p.money-=fee;
   write(key,homes[dk]);write(dk);save();design(p,site,target,back,0)
  }).disabled=beds<need()||rentalActive(target)||!tracked||!ok||p.money<fee||!allowed();
  btn(nav,"Discard draft",()=>{write(dk);save();design(p,site,target,back)})
 }
 b.append(el("h3","","Then & Now"));
 const pick=el("select");pick.setAttribute("aria-label","Compare floor plans");
 pick.add(new Option(draft?"Draft":"Current plan","-1"));
 history.forEach((v,i)=>pick.add(new Option(v.label+" · "+dateText(v.at),i)));
 pick.value=String(index);pick.onchange=()=>design(p,site,target,back,+pick.value,0);b.append(pick);
 function unpack(raw){return typeof raw==="string"?JSON.parse(raw):raw}
 const then=unpack(selected?.data||homes[dk]||homes[key]),now=unpack(homes[key]);
 let angle=target.turn||0;
 btn(b,"Rotate view",()=>{target.turn=(angle+1)%4;save();revisit()});
 const floors=row(b);
 for(const n of [...new Set([0,...Object.keys(then.L||{}).map(Number),...Object.keys(now.L||{}).map(Number)])].sort((x,y)=>x-y))
  btn(floors,"Floor "+hbLevelLabel(n),()=>design(p,site,target,back,index,n),level===n);
 const panels=el("div","plan-pair"),info=el("section","life-entry");b.append(panels,info);
 info.textContent="Tap a room to see details or pin a memory.";
 function panel(label,raw,past){
  const section=el("div");panels.append(section);section.append(el("strong","",label));
  const data=level===0?raw:raw.L?.[level],l=data&&hbFromJson(data);
  if(!l){section.append(el("p","","No floor"));return}
  const c=el("canvas");section.append(c);c.width=angle%2?480:640;c.height=angle%2?640:480;
  const ctx=c.getContext("2d");ctx.translate(c.width/2,c.height/2);ctx.rotate(angle*Math.PI/2);ctx.translate(-320,-240);
  const plan=hgPlan(l);
  hbDrawPlan(c.getContext("2d"),l,plan,20,null,hgFront(l),false,hgFrontPair(l),null);
  c.onclick=e=>{
   const r=c.getBoundingClientRect(),point=new DOMPoint((e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height).matrixTransform(ctx.getTransform().inverse());
   const x=Math.floor(point.x/20),y=Math.floor(point.y/20);
   const i=plan.grid[y*32+x],room=l.rooms[i];if(!room)return;
   const id=level+"/"+i;
   info.replaceChildren(el("strong","",label+" · "+roomArea(room)+" tiles · "+l.furn.filter(f=>hbFurnIn(room,f)).length+" items"));
   if(past){
    info.append(el("p","",selected?.notes?.[id]||"No saved memory."));
    if(selected&&!draft)btn(info,"Preview restoring room",()=>{
     const result=structuredClone(now),data=level===0?result:result.L?.[level],dest=data&&hbFromJson(data);
     const match=dest?.rooms.find(q=>["x0","x1","y0","y1"].every(k=>q[k]===room[k]));
     const shape=r=>roomRects(r).map(rect=>rect.join(",")).sort().join(" / ");
     if(!match||shape(match)!==shape(room))return toast("Choose rooms with matching floor outlines.");
     const prior=l.furn.filter(f=>hbFurnIn(room,f)),remove=dest.furn.filter(f=>hbFurnIn(match,f));
     const stairs=items=>items.filter(f=>f.type.startsWith("stair")).map(f=>[f.type,f.x,f.y,f.rot||0,f.sw||0,f.sh||0].join(",")).sort().join("/");
     if([...prior,...remove].some(f=>f.item493))return toast("Pack tracked furniture before replacing this room.");
     if(stairs(prior)!==stairs(remove))return toast("The stair openings changed. Preview the complete floor plan instead.");
     dest.furn=dest.furn.filter(f=>f.type.startsWith("stair")||!remove.includes(f));
     for(const [k,[uid]] of dest.sleepers)if(remove.some(f=>f.uid===uid))dest.sleepers.delete(k);
     for(const k of ["type","floor","color","wall487"])match[k]=room[k];
     for(const f of prior)if(!f.type.startsWith("stair"))layAdd(dest,{...f,uid:0});
     Object.assign(data,hbToJson(dest));write(dk,result);save();design(p,site,target,back,-1,level)
    });
    return
   }
   const note=el("input");note.placeholder="Memory for this room";note.maxLength=180;note.value=target.notes?.[id]||"";info.append(note);
   btn(info,"Pin memory",()=>{(target.notes??={})[id]=note.value.trim();save();revisit()})
  }
 }
 panel(selected?"Then":draft?"Draft":"Plan",then,true);panel("Now",now,false);
 if(selected)btn(b,"Preview whole restoration",()=>{if(!homes[dk]){write(dk,then);save();design(p,site,target,back)}}).disabled=!!draft;
 const name=el("input");name.placeholder="Name this version";name.maxLength=44;b.append(name);
 btn(b,"Save current plan",()=>{if(!version(name.value.trim()||target.name))return;save();design(p,site,target,back,0)})
}
function apartments(p,block,level){
 const b=page(block?.name||"Apartment buildings",()=>block?apartments(p):phone(p,false,"Homes"));
 const note=el("p");b.append(el("strong","",p.name+" · "+money(p.money)),note);
 function refresh(){save();apartments(p,block,level)}
 if(!block){
  btn(b,"Build new",()=>buildBlock(p));
  if(p.home&&p.homeType==="APARTMENT"&&!p.unitKey)btn(b,"Convert existing apartment",()=>buildBlock(p,true));
  for(const h of state.blocks492||[]){
   const free=h.units.filter(u=>!tenants(u).length&&(u.condo==null||u.condo===p.id));
   btn(b,h.name+" · "+free.length+" available"+(h.owner===p.id?" · Owner":""),()=>apartments(p,h),h.units.some(u=>u.key===p.unitKey))
  }
  return
 }
 const owner=p.id===block.owner;
 const floors=[...new Set(block.units.map(u=>u.floor))].sort((a,b)=>a-b);
 level??=block.units.find(u=>u.key===p.unitKey)?.floor??floors[0];
 const nav=row(b);
 for(const n of floors)btn(nav,"Floor "+n,()=>apartments(p,block,n),n===level);
 b.append(el("small","","Shared hall · stairs"+(block.lift?" · elevator":"")));
 if(owner){
  const controls=row(b);
  for(const [key,label] of [["lift","Elevator"],["quiet","Quiet hours 10 PM–7 AM"],["auto","Auto repairs"],["events","Tenant alerts"]])
   btn(controls,label,()=>{block[key]=!block[key];refresh()},!!block[key]);
  btn(controls,"Copy empty floor · $900",()=>copyFloor(p,block,level,floors.at(-1)+1)).disabled=p.money<900||floors.at(-1)>=12||block.units.filter(u=>u.floor===level).length!==2;
 }
 btn(b,"Locate",()=>{close();following=null;map.flyTo({center:[block.lng,block.lat],zoom:18})});
 for(const u of block.units){
  if(u.floor!==level)continue;
  const group=tenants(u),mine=owner||u.condo===p.id,here=p.unitKey===u.key;
  const box=el("section","life-entry");b.append(box);
  box.append(el("strong","","Floor "+u.floor+" · "+u.name),el("small","",(group.map(q=>q.name).join(", ")||"Vacant")+" · "+(u.condo!=null?"Condo":money(u.rent)+"/week")+" · "+(u.pets?"Pets welcome":"No pets")));
  const r=row(box),proxy=()=>house(p,{...block,name:u.name,key:u.key});
  if(here){
   btn(r,"Inside",()=>{close();openHomeInside(p)});
   btn(r,"Collect mail · "+(u.mail||0)+" letters, "+(u.parcels||0)+" packages",()=>{u.mail=u.parcels=0;refresh()});
   btn(r,u.repair?"Repair requested":"Request repair",()=>{u.repair=true;refresh()}).disabled=!!u.repair
  }
  if(owner&&u.repair)btn(r,"Repair "+u.name+" · $20",()=>{if(p.money>=20){p.money-=20;u.repair=false;refresh()}}).disabled=p.money<20;
  if(here||mine&&!group.length)btn(r,"Design",()=>design(p,block,u,refresh));
  if(here||mine&&!group.length)btn(r,"Renovate",()=>{close();openHomeBuild(here?p:proxy())});
  if(u.payer===p.id){
   box.append(el("small","","Deposit "+money(u.deposit||0)+(mine?"":" · Due day "+u.next)));
   if(u.arrears)btn(box,"Settle rent · "+money(u.arrears),()=>{payRent(block,u,u.arrears);refresh()}).disabled=p.money<u.arrears;
  }
  if(group.length){unitGuests(box,p,block,u,group,here,refresh);continue}
  if(owner&&u.condo==null){
   btn(r,u.pets?"Disallow pets":"Allow pets",()=>{u.pets=!u.pets;refresh()});
   for(const delta of [-10,10])btn(r,delta<0?"Rent −$10":"Rent +$10",()=>{u.rent+=delta;refresh()}).disabled=u.rent+delta<10||u.rent+delta>999
  }
  if(u.condo!=null&&u.condo!==p.id)continue;
  if(mine)btn(r,"Move in",()=>lease(p,block,u,false));
  else{
   btn(r,"Rent · "+money(u.rent*2),()=>lease(p,block,u,false));
   btn(r,"Buy condo · "+money(u.rent*20),()=>lease(p,block,u,true))
  }
 }
}
function buildBlock(p,convert=false){
 const b=page(convert?"Convert apartment":"Build apartments",()=>apartments(p));
 const pos=convert?p.home:map.getCenter(),name=el("input"),note=el("p");
 name.placeholder="Building name";name.maxLength=48;
 b.append(name,el("small","",(convert?"Current address":"Map center")+" · "+pos.lat.toFixed(5)+", "+pos.lng.toFixed(5)),note);
 for(const [kind,floors] of [["Duplex",1],["Four apartments",2],["Mid-rise",5]]){
  if(convert&&floors!==1)continue;
  const cost=convert?0:900*floors;
  btn(b,kind+" · "+money(cost),()=>{
   const blocks=state.blocks492??=[];
   if(blocks.length>=60||blocks.some(h=>distM(h.lng,h.lat,pos.lng,pos.lat)<5)){note.textContent="Choose a different site or check the 60 building limit.";return}
   if(p.money<cost||p.age<18)return;
   const h={id:crypto.randomUUID(),owner:p.id,name:name.value.trim()||kind,lat:pos.lat,lng:pos.lng,units:[],quiet:true,auto:true,lift:floors>1};
   for(let floor=1;floor<=floors;floor++)for(let n=1;n<=2;n++)h.units.push({floor,name:String(floor*100+n),key:"unit-"+crypto.randomUUID(),pets:true,rent:90});
   if(convert){
    const group=household(p),old=hbKey(p),u=h.units[0];
    if(group.some(a=>a.homeTask||a.homeLoan||a.getaway||a.dorm||a.yard499||a.run499)){note.textContent="Finish activities and pay off any mortgage first.";return}
    u.condo=u.payer=p.id;
    if(state.homes?.[old])state.homes[u.key]=structuredClone(state.homes[old]);
    if(state.farms490?.[old]){state.farms490[u.key]=state.farms490[old];delete state.farms490[old]}
    for(const a of group){a.unitKey=u.key;a.homeName=h.name+" · "+u.name;a.homeOwned=false;placeHomeMarker(a)}
   }
   blocks.push(h);p.money-=cost;save();blockPins();apartments(p,h)
  }).disabled=p.money<cost||p.age<18
 }
}
const blockMarkers=new Map();
function blockPins(){
 for(const h of state.blocks492||[]){
  if(blockMarkers.has(h.id))continue;
  const button=el("button");button.title=h.name;button.setAttribute("aria-label",h.name);button.innerHTML=iconSvg("city",24);
  button.onclick=e=>{e.stopPropagation();const p=selected||personById(state.mainId)||personById(h.owner);if(p)apartments(p,h)};
  blockMarkers.set(h.id,new maplibregl.Marker({element:button}).setLngLat([h.lng,h.lat]).addTo(map))
 }
}
function lease(p,h,u,buy){
 const b=page(h.name+" · "+u.name,()=>apartments(p,h)),ids=new Set([p.id]);
 const mine=h.owner===p.id||u.condo===p.id,cost=mine?0:u.rent*(buy?20:2);
 b.append(el("strong","",mine?"Owner move":buy?"Buy condo":"First week and refundable deposit"),el("small","","Move with"));
 const prev=unitOf(p);
 for(const a of household(p))if(a!==p){
  const label=el("label"),input=el("input");input.type="checkbox";
  if(prev?.payer===p.id){input.checked=true;ids.add(a.id)}
  input.onchange=()=>input.checked?ids.add(a.id):ids.delete(a.id);
  label.append(input,document.createTextNode(" "+a.name));b.append(label)
 }
 const note=el("p");b.append(note);
 btn(b,"Confirm move · "+money(cost),()=>{
  const group=Array.from(ids,personById),fail=t=>note.textContent=t;
  if(p.age<18||p.money<cost||tenants(u).length)return fail("Choose an adult with enough funds and an empty unit.");
  if(group.some(a=>!a||a.trip||a.stay||a.getaway||a.tour||a.dorm||a.homeTask||a.yard499||a.run499||a.resp||a.prevHome||a.homeOwned))return fail("Finish trips and activities, leave dorms and sell any primary home first.");
  if(!u.pets&&state.pets.some(q=>ids.has(q.owner)))return fail("Choose a pet-friendly unit.");
  if(prev?.arrears||prev&&ids.has(prev.payer)&&(prev.payer!==p.id||tenants(prev).some(a=>!ids.has(a.id))))return fail("Settle rent first and have the leaseholder move everyone together.");
  if(prev?.payer===p.id){p.money+=prev.deposit||0;prev.deposit=0;delete prev.payer;delete prev.keys;delete prev.bell}
  u.deposit=mine||buy?0:u.rent;u.next=Math.floor(state.minutes/1440)+7;u.payer=p.id;
  if(buy)u.condo=p.id;
  p.money-=cost;const owner=personById(h.owner);if(owner)owner.money+=cost-u.deposit;
  for(const a of group){
   a.unitKey=u.key;a.home={lat:h.lat,lng:h.lng};a.homeType="APARTMENT";a.homeName=h.name+" · "+u.name;
   a.homeAddr=a.homeReg=a.to=a.route=null;a.asleep=false;placeHomeMarker(a)
  }
  save();apartments(p,h)
 },true)
}


function house(p,v){
 // Let the existing builder edit a different layout without moving the primary home.
 const proxy=Object.create(p);
 Object.assign(proxy,{home:{lat:v.lat,lng:v.lng},homeName:v.name,retreatKey:v.key});
 for(const key of ["money","debtDays"])Object.defineProperty(proxy,key,{get:()=>p[key],set:x=>p[key]=x});
 return proxy;
}
const plans=[["Cabin",1200],["Cottage",2600],["Villa",4800]];
function vacationLayout(price){
 const l=hbStarter(),x=HG.OX+16,y=HG.OY;
 l.furn.find(f=>f.type==="bed_s").type="bed_d";
 for(const [cost,start,end] of [[2600,0,6],[4800,6,11]]){
  if(price<cost)break;
  hbAddRoom(l,0,x,y+start,x+6,y+end);
  l.furn.push(newFurn("bed_d",x+1,y+start+1,0));
 }
 layAssign(l);return l
}
function purchase(p){
 const b=page("Buy a vacation home",()=>retreats(p)),name=el("input"),center=map.getCenter();
 let index=0;
 name.placeholder="Property name";name.maxLength=42;
 b.append(el("small","","Available "+money(p.money)),name);
 const options=el("div"),info=el("p");
 b.append(options,info);
 function field(label,value){
  const wrap=el("label","",label+" "),input=el("input");
  input.type="number";input.step="any";input.value=value.toFixed(6);
  wrap.append(input);b.append(wrap);return input
 }
 const lat=field("Latitude",center.lat),lng=field("Longitude",center.lng);
 const moves=row(b);
 for(const [label,y,x] of [["North",1,0],["South",-1,0],["West",0,-1],["East",0,1]]){
  btn(moves,label,()=>{
   lat.value=(+lat.value+y*5/111320).toFixed(6);
   lng.value=(+lng.value+x*5/(111320*Math.cos(+lat.value*Math.PI/180))).toFixed(6);
   preview()
  });
 }
 btn(b,"Use map center",()=>{lat.value=center.lat;lng.value=center.lng;preview()});
 b.append(el("small","","Each step moves the site about 5 m. Check the pin before buying."));
 const warn=el("p");b.append(warn);
 const pin=new maplibregl.Marker().setLngLat(center).addTo(map);
 const dialog=b.closest("dialog");
 let camera;
 function restore(){
  if(!camera)return;
  dialog.classList.remove("site-preview");
  map.jumpTo(camera);following=camera.follow;camera=null
 }
 const site=btn(b,"Preview site",()=>{
  if(camera){restore();site.textContent="Preview site";return}
  if(!preview())return;
  camera={center:map.getCenter(),zoom:map.getZoom(),follow:following};
  following=null;map.jumpTo({center:[+lng.value,+lat.value],zoom:18});
  dialog.classList.add("site-preview");site.textContent="Back to purchase"
 });
 site.classList.add("site-control");
 const watch=new MutationObserver(()=>{if(!b.isConnected||!dialog.open){restore();pin.remove();watch.disconnect()}});
 watch.observe(dialog,{childList:true,subtree:true,attributes:true,attributeFilter:["open"]});
 const confirm=btn(b,"Confirm purchase",()=>{
  if(!preview())return;
  const [kind,price]=plans[index],id=crypto.randomUUID();
  const v={id,key:"vac-"+id,owner:p.id,lat:+lat.value,lng:+lng.value,name:name.value.trim()||kind,price,food:0};
  (state.retreats??=[]).push(v);
  (state.homes??={})[v.key]=hbToJson(vacationLayout(price));
  p.money-=price;pin.remove();save();pins();retreats(p)
 },true);
 function preview(){
  const y=lat.valueAsNumber,x=lng.valueAsNumber,price=plans[index][1];
  const owned=(state.retreats||[]).filter(v=>v.owner===p.id);
  const valid=Math.abs(y)<=85&&Math.abs(x)<=180;
  if(valid)pin.setLngLat([x,y]);
  warn.textContent=!valid?"Check both coordinates.":p.age<18?"Choose an adult.":p.money<price?"Insufficient funds.":owned.length>=12?"You already own 12 vacation homes.":owned.some(v=>distM(v.lng,v.lat,x,y)<5)?"You already own this site.":"";
  confirm.textContent="Confirm purchase · "+money(price);
  site.disabled=!!warn.textContent;confirm.disabled=!!warn.textContent;return !confirm.disabled
 }
 lat.oninput=lng.oninput=preview;
 function draw(){
  options.replaceChildren();
  const r=row(options);
  plans.forEach(([kind,price],i)=>btn(r,kind+" · "+money(price),()=>{index=i;draw()},i===index));
  info.textContent=(index+1)+" bedroom"+(index?"s":"")+" · "+(index+4)+" rooms";
  preview()
 }
 draw()
}
function supplies(p,v){
 const b=page(v.name,()=>retreats(p));
 const here=()=>p.getaway?.id===v.id&&p.getaway.phase==="stay";
 function refresh(){save();supplies(p,v)}
 function buy(label,key,count,cost){
  btn(b,label,()=>{if(p.money<cost)return;p.money-=cost;v[key]=(v[key]||0)+count;refresh()}).disabled=p.money<cost
 }
 b.append(el("h3","","Supplies · "+money(p.money)),el("p","","Pantry · "+(v.food||0)+" portions"));
 buy("Order groceries · $12 for 4","food",4,12);
 btn(b,"Cook a meal",()=>{if(here()&&v.food>0){v.food--;p.hunger=100;refresh()}}).disabled=!here()||!(v.food>0);
 const guests=()=>state.pets.filter(a=>p.getaway?.pets?.includes(a.id)&&personById(a.owner)?.getaway?.phase==="stay"&&personById(a.owner).getaway.id===v.id);
 for(const k of ["Spare clothes","Pet supplies"]){
  if(!v[k])buy(k+" · Buy 3 for $8",k,3,8);
  else btn(b,k+" · Use 1 of "+v[k],()=>{
   if(!here()||!v[k])return;
   if(k==="Spare clothes")p.hygiene=100;
   else {const pets=guests();if(!pets.length)return;for(const a of pets)a.hunger=1}
   v[k]--;refresh()
  }).disabled=!here()||(k==="Pet supplies"&&!guests().length)
 }
 if(!here())b.append(el("small","","Start a stay to use these supplies."));
 b.append(el("h3","","Favorite view"));
 choices(b,["Water","Street","Garden","Sunset"],v.view||"Water",x=>{v.view=x;refresh()})
}
function retreats(p){
 const body=page("Vacation homes",()=>phone(p,false,"Homes"));
 body.append(el("p","","Choose a cabin, cottage or villa. Owner stays and driving are free. Buy supplies as needed."));
 btn(body,"Buy at map center · From $1,200",()=>purchase(p));
 const visiting=state.retreats?.find(v=>v.id===p.getaway?.id&&v.owner!==p.id);
 if(visiting){
  body.append(el("h3","",status(p)));
  if(p.getaway.phase==="stay")btn(body,"Inside",()=>{close();openHomeInside(house(p,visiting))});
  if(p.getaway.phase!=="back"&&!p.getaway.flying)btn(body,"Return home",()=>{if(p.getaway?.id===visiting.id&&!p.getaway.flying){
   for(const other of state.people)if(other.getaway?.driver501===p.id)delete other.getaway.driver501;
   delete p.getaway.driver501;p.getaway.phase="back";
  }save();close()})
 }

 for(const v of state.retreats||[]){
  if(v.owner!==p.id)continue;
  body.append(el("h3","",v.name),el("small","",v.lat.toFixed(5)+", "+v.lng.toFixed(5)));
  const row=el("div","life-row");body.append(row);
  btn(row,"Guest stays",()=>rentalDesk(p,v));
  if(!rentalActive(v))btn(row,"Assign rooms",()=>roomDesk(p,v));
  if(rentalActive(v)){
   body.append(el("p","","Rental guests are here. Apply renovations after checkout."));
   btn(row,"Design",()=>design(p,v,v,()=>retreats(p)));continue
  }
  btn(row,"Supplies",()=>supplies(p,v));
  btn(row,"Locate",()=>{close();following=null;map.flyTo({center:[v.lng,v.lat],zoom:17})});
  btn(row,"Renovate",()=>{close();openHomeBuild(house(p,v))});
  btn(row,"Design",()=>design(p,v,v,()=>retreats(p)));
  btn(row,"Inside",()=>{close();openHomeInside(house(p,v))});
  if(v.plan){
   body.append(el("p","","Leaves "+dateText(v.plan.at)+" · "+clockText(v.plan.at)+" · "+duration(v.plan)+" · "+v.plan.ids.map(id=>personById(id)?.name).filter(Boolean).join(", ")));
   checklist(body,v.plan);
   btn(row,"Cancel stay",()=>{delete v.plan;save();retreats(p)});
  }else if(p.getaway?.id===v.id){
   body.append(el("p","",status(p)+" · "+duration(p.getaway)));
   if(p.getaway.phase!=="back"&&!state.people.some(a=>a.getaway?.id===v.id&&a.getaway.flying))btn(row,"Return together",()=>{for(const a of state.people)if(a.getaway?.id===v.id&&!a.getaway.flying)a.getaway.phase="back";save();close()});
  }else if(!state.people.some(q=>q.getaway?.id===v.id))btn(row,"Stay",()=>book(p,v),true);
  else body.append(el("small","","Guests are returning home."));
 }
}
const shown=new Map();
function pins(){
 for(const v of state.retreats||[]){
  const owner=personById(v.owner);if(!owner||shown.has(v.id))continue;
  const button=el("button");button.title=v.name;button.setAttribute("aria-label",v.name);button.innerHTML=CI.home;
  button.style.cssText="width:30px;height:30px;border:0;border-radius:12px;background:var(--acc);color:var(--onacc);cursor:pointer";
  button.onclick=e=>{e.stopPropagation();retreats(owner)};
  shown.set(v.id,new maplibregl.Marker({element:button}).setLngLat([v.lng,v.lat]).addTo(map));
 }
 for(const [id,m] of shown)if(!state.retreats?.some(v=>v.id===id&&personById(v.owner))){m.remove();shown.delete(id)}
}
function duration(plan){
 return plan.open?"Until I leave":plan.today?"Today":plan.days+" night"+(plan.days===1?"":"s")
}
function ownerFlight(home,v,places){
 if(!home)return null;
 const airport=places.filter(q=>q.type==="AIRPORT"&&distM(home.lng,home.lat,q.x,q.y)<80000)
  .sort((a,b)=>distM(home.lng,home.lat,a.x,a.y)-distM(home.lng,home.lat,b.x,b.y))[0];
 const dest=flightList().sort((a,b)=>mDist(a,v)-mDist(b,v))[0];
 if(!airport||!dest||distM(airport.x,airport.y,dest.lng,dest.lat)<50000||mDist(dest,v)>=mDist(home,v))return null;
 const from=[airport.x,airport.y],to=[dest.lng,dest.lat];
 return {from,to,label:dest.label,minutes:planeMinutes(from,to),ticket:Math.round(Math.min(1500,80+mDist(home,dest)*.0001))}
}
function book(p,v){
 const b=page(v.name,()=>retreats(p)),when=el("select"),days=el("select"),ids=[p.id],pets=[];
 ["Now","In one hour","Tomorrow at 8 AM"].forEach((s,i)=>when.add(new Option(s,i)));
 for(let i=1;i<=14;i++)days.add(new Option(i+" night"+(i>1?"s":""),i));
 days.add(new Option("Today","today"));days.add(new Option("Until I leave","open"));
 when.setAttribute("aria-label","Departure");days.setAttribute("aria-label","Length of stay");
 days.onchange=()=>{when.disabled=days.value==="today";if(when.disabled)when.value="0"};
 b.append(el("h3","","Free owner stay"),when,days);
 const route=ownerFlight(p.home,v,state.places),transport=row(b),quote=el("small");
 let air=false,rest=false;
 b.append(quote,el("h3","","Bring someone"));
 const animals=el("div","life-content");animals.style.flex="none";animals.style.overflow="visible";
 function check(parent,a,arr,text){
  const label=el("label"),box=el("input");box.type="checkbox";box.checked=arr.includes(a.id);
  label.append(box,document.createTextNode(" "+text));parent.append(label);
  box.onchange=()=>{
   if(box.checked)arr.push(a.id);else arr.splice(arr.indexOf(a.id),1);
   if(arr===ids){drawPets();pricing()}
  }
 }
 function drawPets(){
  const eligible=(state.pets||[]).filter(a=>ids.includes(a.owner));
  for(let i=pets.length-1;i>=0;i--)if(!eligible.some(a=>a.id===pets[i]))pets.splice(i,1);
  animals.replaceChildren();
  eligible.forEach(a=>check(animals,a,pets,a.name+" · "+personById(a.owner).name))
 }
 contacts(p).forEach(a=>check(b,a,ids,a.name));
 b.append(el("h3","","Pets"),el("small","","Pets staying home are automatically cared for."),animals);
 drawPets();
 const msg=el("p");b.append(msg);
 const confirm=btn(b,"Book free stay",()=>{
  if(v.plan||ids.some(id=>personById(id)?.getaway)){
   msg.textContent="Someone is already on a stay. Wait for their return or change your guests.";return
  }
  const now=localAt(p.lat,p.lng);
  const at=state.minutes+[0,60,(Math.floor(now/1440)+1)*1440+480-now][+when.value];
  const cost=air?route.ticket*ids.length:0;
  if(cost>p.money){msg.textContent="Not enough for airfare.";return}
  const plan={at,days:Number(days.value)||1,today:days.value==="today",open:days.value==="open",ids,pets,air:air?route:null,cost,rest:rest&&!air};
  if(rentalActive(v,at,plan.open?Infinity:at+(plan.days+1)*1440)){msg.textContent="These dates overlap a guest reservation.";return}
  if((state.vacs||[]).some(trip=>stayConflict(plan,trip)))return toast("A traveler already has a trip booked.");
  v.plan=plan;save();retreats(p)
 },true)
 function pricing(){
  transport.replaceChildren();
  btn(transport,"Drive",()=>{air=false;pricing()},!air);
  btn(transport,"Fly",()=>{air=true;pricing()},air).disabled=!route;
  if(!air)btn(transport,"15-minute roadside break",()=>{rest=!rest;pricing()},rest);
  quote.textContent=air?route.label+" · Airfare only · "+money(route.ticket*ids.length):"Free drive and stay"+(route?"":" · No suitable airport pair");
  confirm.textContent=air?"Book flight · "+money(route.ticket*ids.length):"Book free stay";
  confirm.disabled=air&&route.ticket*ids.length>p.money
 }
 pricing()
}

function departures(){
 for(const v of state.retreats||[]){
  const plan=v.plan;if(!plan||state.minutes<plan.at)continue;
  const party=plan.ids.map(personById);
  delete v.plan;
  if(party.some(p=>!p||p.yard499||p.run499||p.trip||p.stay||p.tour||p.resp||p.getaway||!p.home)){
   toast("Stay cancelled. Each guest needs a home and must be available.");save();continue
  }
  if(plan.air){
   if(party[0].money<plan.cost){toast("Stay cancelled. Not enough for airfare.");save();continue}
   party[0].money-=plan.cost
  }
  for(const p of party){
   delete p.homeTask;p.route=p.doing=p.errand=null;p.asleep=p.toBed=false;
   const sitter=personById(p.sitter491);
   if(sitter&&!plan.ids.includes(sitter.id)&&!sitter.getaway&&!sitter.trip){
    for(const q of state.pets.filter(q=>q.owner===p.id&&!plan.pets.includes(q.id))){
     const paw=q.paw??={};paw.why="Home care with "+sitter.name;
     (paw.trail??=[]).push({t:state.minutes,why:paw.why});paw.trail=paw.trail.slice(-120)
    }
   }
   const lead=party[0],shared=!plan.air&&lead!==p&&drives(lead)&&mDist(lead.home,p.home)<35&&mDist(lead,p)<35;
   p.getaway={id:v.id,name:v.name,driver501:shared?lead.id:null,phase:"out",days:plan.days,pets:plan.pets,open:plan.open,today:plan.today,party:plan.ids,air:plan.air,rest:plan.rest,distance:mDist(p,v)};
  }
  toast("Leaving for "+v.name);save()
 }
}
function travel(p,dt){
 const g=p.getaway,v=state.retreats?.find(h=>h.id===g.id);
 if(!v||!p.home){delete p.getaway;return false}
 if(g.air&&g.phase!=="stay"&&g.landed!==g.phase){
  const out=g.phase==="out",from=out?g.air.from:g.air.to,to=out?g.air.to:g.air.from;
  if(!g.flying){
   if(!walkTo(p,dt,...from,"airport-"+g.phase))return true;
   g.flying={start:state.minutes};p.route=null
  }
  const ratio=Math.min(1,Math.max(0,(state.minutes-g.flying.start)/g.air.minutes));
  p.lng=from[0]+(to[0]-from[0])*ratio;p.lat=from[1]+(to[1]-from[1])*ratio;
  if(ratio>=1){g.landed=g.phase;delete g.flying}
  return true
 }
 if(g.phase==="out"&&g.rest&&mDist(p,v)<g.distance/2){
  g.stopUntil=state.minutes+15;g.rest=false
 }
 if(g.phase==="out"&&g.stopUntil>state.minutes)return true;
 if(g.phase==="out"&&walkTo(p,dt,v.lng,v.lat,"stay"+v.id)){
  g.phase="stay";p.fun=100;
  if(!g.open&&!g.imported){
   const party=state.people.filter(a=>a.getaway?.id===v.id);
   const local=localAt(v.lat,v.lng);
   const end=state.minutes+(g.today?1440-((local%1440+1440)%1440):g.days*1440);
   for(const a of party)if(a.getaway.phase==="stay")a.getaway.until=end
  }
 }
 if(g.phase==="stay"){
  if(!g.open&&state.minutes>=g.until&&!state.people.some(a=>a.getaway?.id===g.id&&a.getaway.phase==="out"))g.phase="back";
  else if(blockOf(p).k==="SLEEP")p.energy=Math.min(100,p.energy+dt/5);
 }
 if(g.phase==="back"&&walkHome(p,dt)){delete p.getaway;p.route=null;save()}
 return true
}
function limitChips(box){
 const items=Array.from(box.children),w=Math.min(800,box.clientWidth||innerWidth-20);
 if(items.length&&state.mainId!=null&&personById(state.mainId))items[0].classList.add("mainChip");
 if(items.length*94<=w)return;
 const n=Math.max(1,Math.floor((w-54)/94));
 const rest=items.slice(n);rest.forEach(b=>b.remove());
 const more=btn(box,"+"+rest.length,()=>dropdown(more,rest.map(b=>[b.textContent,()=>b.click()])));
 more.className="chip";
}
function speedLabel(){
 const b=$("speedChoice");if(b)b.textContent=(state.speed===0?"Pause":state.speed===.25?"Slow":state.speed+"x")+" ▾";
}
function toolbar(){
 const speeds=$("spd"),row=speeds.nextElementSibling;
 const w=Math.min(540,$("top").clientWidth-20);
 const controls=["add","everyone","srchb","sirenb","statb","govb","gear"].map($);
 row.append($("gear"));
 $("everyone").setAttribute("aria-label","People");
 const labels=w>=310,slots=Math.max(3,Math.floor((w-(labels?48:0))/48)),count=slots>=7?7:slots-1;
 $("add").innerHTML=labels?"+ Person":iconSvg("person",22)+"+";
 $("everyone").innerHTML=labels?"People":iconSvg("people",22);
 controls.forEach((b,i)=>b.hidden=i>=count);
 $("toolMore")?.remove();
 if(count<7){
  const more=btn(row,"",()=>dropdown(more,controls.slice(count).map(b=>[b.getAttribute("aria-label"),()=>b.click()])));
  more.id="toolMore";more.className="pill ic";more.setAttribute("aria-label","More map controls");more.innerHTML=iconSvg("gear",22);
 }
 row.style.gridTemplateColumns=(labels?"1.55fr 1.55fr ":"1fr 1fr ")+"1fr ".repeat(Math.min(slots,7)-2);
 const buttons=[...speeds.querySelectorAll("[data-s]")];
 $("speedChoice")?.remove();
 buttons.forEach((b,i)=>b.hidden=w<336&&i!==0&&!(i===2&&w>=240));
 buttons[0].innerHTML=w>=336?"Pause":iconSvg("pause",22)||"Pause";
 buttons[0].setAttribute("aria-label","Pause");
 speeds.style.gridTemplateColumns=w>=336?"1.22fr repeat(6,1fr)":w>=240?"1fr 2fr 1fr 1fr":"1fr 2fr 1fr";
 if(w<336){
  const choice=btn(speeds,"",()=>dropdown(choice,buttons.slice(1).map(b=>[b.textContent,()=>b.click(),+b.dataset.s===state.speed])));
  choice.className="pill";choice.id="speedChoice";buttons[0].after(choice);speedLabel();
 }
 buildChips();
}

function statsProfile(b,p){
 b.replaceChildren();b.scrollTop=0;
 function text(t){if(t!=null&&t!=="")b.append(el("p","",String(t)))}
 function section(t){b.append(el("h4","",t))}
 btn(b,"‹ All people",()=>{renderStatPeople(b);b.scrollTop=0}).className="profileBack";
 const head=row(b);head.append(portrait(p),el("strong","",p.name));
 btn(head,"Locate",()=>{dlgShow(false);focus(p)});
 text(p.age+" · "+ageStage(p.age)+" · "+moodLabel(moodOf(p))[0]);text(statusText(p));
 if(p.sickUntil>state.minutes)text("Sick");if(p.rx)text("Has a prescription to pick up at a pharmacy");
 section("Needs");
 for(const name of ["Hunger","Energy","Fun","Health"]){
  const val=Math.round(meterValue(p,name)),r=el("div","need");r.dataset.need=name;
  const track=el("i"),fill=el("b");fill.style.width=val+"%";track.append(fill);r.append(el("span","",name),track,el("em","",val+"%"));b.append(r)
 }
 if(state.recaps?.[p.id]){section("Yesterday");text(state.recaps[p.id])}
 if(p.age>=5&&p.age<18&&Number.isFinite(p.grade))text("Grades · "+Math.round(p.grade*100)+"%");
 section("Money and work");text(money(p.money));text(p.retired?"Retired":p.jobless?"Looking for work":[p.jobTitle||p.job,p.workName].filter(Boolean).join(" · "));
 if(p.daysWorked>0)text(p.daysWorked+" days worked"+(Number.isFinite(p.perf)?" · Work performance "+Math.round(100*p.perf)+"%":""));
 if(p.education)text("Education · "+p.education);
 section("Home");text(p.homeName||"No home yet");text(p.homeAddr);
 for(const member of household(p))if(member!==p)btn(b,member.name,()=>statsProfile(b,member));
 section("Getting around");text(p.mode||"Walk");
 section("Personality and skills");
 for(const k of p.traits||[])text(gi(TRAITS,k)?.[1]||k);
 text(p.hobby?gi(SKILLS,p.hobby)?.[1]||p.hobby:"No hobby yet");
 for(const [k,label] of SKILLS)if(skillLevel(p,k))text(label+" · Level "+skillLevel(p,k));
 section("Family and friends");
 const links=state.rels.filter(r=>r.a===p.id||r.b===p.id);
 if(!links.length)text("No relationships yet.");
 for(const r of links){const q=relOther(r,p);if(q)btn(b,q.name+" · "+relTitle(r,q)+" · "+r.bond,()=>statsProfile(b,q))}
 const pets=petsOf(p);
 if(pets.length){section("Pets");for(const q of pets)btn(b,q.name,()=>pawprints(p,q))}
}
const markerLabels={people:"Your characters",npc:"Townspeople",pins:"Home and work pins",biz:"Businesses",landmarks:"Landmarks",incident:"Incidents",car:"Cars",traffic:"Traffic lights"};
const presets=["Family","Travel","Emergency","All town"];
const roadDefaults=new Map();
function roadLabels(){
 const style=map.getStyle();if(!style?.layers)return;
 for(const l of style.layers){
  if(l.type!=="symbol"||!l.layout?.["text-field"]||!(/road|highway|shield|route|street/i.test(l.id)||l["source-layer"]==="transportation_name"))continue;
  if(!roadDefaults.has(l.id))roadDefaults.set(l.id,{size:l.layout["text-size"]??16,visibility:l.layout.visibility||"visible"});
  const orig=roadDefaults.get(l.id),n=SET.streetScale??1;
  map.setLayoutProperty(l.id,"visibility",n===0?"none":orig.visibility);
  if(!n)continue;
  const scale=v=>typeof v==="number"?v*n:["*",v,n];
  let size=orig.size;
  if(n!==1){
   if(size.stops)size={...size,stops:size.stops.map(([x,y])=>[x,scale(y)])};
   else if(Array.isArray(size)&&["step","interpolate"].includes(size[0])){
    const first=size[0]==="step"?2:4;
    size=size.map((v,j)=>j>=first&&(j-first)%2===0?scale(v):v)
   }else size=scale(size)
  }
  map.setLayoutProperty(l.id,"text-size",size)
 }
}
function markerPrefs(){
 const sizes=SET.markerSizes||{};
 for(const k of Object.keys(markerLabels))document.documentElement.style.setProperty("--marker-"+k,(sizes[k]||100)/100);
 SET.iscale=(sizes.biz||Math.round((SET.iscale||1)*100))/100;
 if(!map.getStyle())return;
 applyPins();
 if(map.getLayer("ex-lm-pin"))map.setLayoutProperty("ex-lm-pin","icon-size",.85*(sizes.landmarks||100)/100);
 for(const id of ["sig-ns","sig-ew"])if(map.getLayer(id))map.setPaintProperty(id,"circle-radius",5*(sizes.traffic||100)/100);
}
function hours(q){
 const b=page("Opening hours"),modes=["Usual hours","Custom hours","Open 24/7"];
 let mode=q.hrMode||0;
 const buttons=el("div"),times=row(b),msg=el("p");b.prepend(el("strong","",q.name),buttons);
 function field(label,t){
  const l=el("label","",label+" "),a=el("input");a.type="time";
  a.value=new Date(Math.round(t*60)*60000).toISOString().slice(11,16);
  l.append(a);times.append(l);return a
 }
 const open=field("Opens",q.hrOpen??9),end=field("Closes",q.hrClose??17);
 function render(){
  buttons.replaceChildren();choices(buttons,modes,modes[mode],x=>{mode=modes.indexOf(x);render()});
  times.style.display=mode===1?"flex":"none";msg.textContent=mode===1?"Earlier closing times mean the following morning.":""
 }
 render();b.append(msg);
 btn(b,"Save hours",()=>{
  if(mode===1){
   const x=open.valueAsNumber/3600000,y=end.valueAsNumber/3600000;
   if(!Number.isFinite(x+y)||x===y){msg.textContent="Choose two different times or use Open 24/7.";return}
   q.hrOpen=x;q.hrClose=y<x?y+24:y
  }
  q.hrMode=mode;save();close();showPlace(q.id)
 },true)
}
function mapDetails(b){
 const box=el("section","markerDetails");b.prepend(box);
 const sizes=SET.markerSizes??={biz:Math.round((SET.iscale||1)*100)};
 const view=SET.markerView||"All town";
 const views=SET.markerViews??={};
 const store=()=>{views[view]={sizes:{...sizes},vs:{...SET.vs}};save()};
 box.append(el("h4","","Map details"),el("p","","Street names and route numbers"));
 const road=row(box);
 for(const [name,n] of [["Off",0],["Small",.85],["Normal",1],["Large",1.3]])btn(road,name,()=>{SET.streetScale=n;roadLabels();save();renderIcons(b)},n===(SET.streetScale??1));
 Nature501.controls(box);
 box.append(el("p","","Marker presets · changes stay with this view"));
 choices(box,presets,view,name=>{
  store();SET.markerView=name;
  const big=name==="Family"?["people","pins"]:name==="Travel"?["car","traffic"]:name==="Emergency"?["incident"]:null;
  SET.markerSizes=views[name]?.sizes||Object.fromEntries(Object.keys(markerLabels).map(k=>[k,big?big.includes(k)?100:40:100]));
  SET.vs=views[name]?.vs||Object.fromEntries(["train","bus","plane","emerg"].map(k=>[k,name==="All town"||(name==="Travel"&&k!=="emerg")||(name==="Emergency"&&k==="emerg")?100:40]));
  markerPrefs();vehRescale();save();renderIcons(b)
 });
 box.append(el("h4","","Marker sizes"));
 for(const [k,label] of Object.entries({...markerLabels,train:"Trains",bus:"Buses",plane:"Planes",emerg:"Emergency and service vehicles"})){
  const r=el("label","range499"),input=el("input"),value=el("strong"),target=markerLabels[k]?sizes:SET.vs;
  input.type="range";input.min=25;input.max=160;input.step=5;input.value=target[k]??100;value.textContent=input.value+"%";
  input.oninput=()=>{target[k]=+input.value;value.textContent=input.value+"%";if(markerLabels[k])markerPrefs();else vehRescale()};
  input.onchange=store;r.append(el("span","",label),value,input);box.append(r)
 }
 btn(box,"Reset all sizes to 100%",()=>{
  for(const k of Object.keys(markerLabels))sizes[k]=100;
  for(const k of Object.keys(SET.vs))SET.vs[k]=100;
  store();markerPrefs();vehRescale();renderIcons(b)
 })
}

function init(){
 const filter=btn(document.body,"",()=>{DLG.kind="icons";DLG.tab="Map details";renderDlg();dlgShow(true)});
 filter.id="filter499";filter.setAttribute("aria-label","Map details");filter.innerHTML='<svg viewBox="0 0 32 32" width="25" height="25" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5H23L15 15V26L10 23V15Z M20 16H30 M20 21H30 M20 26H30"/></svg>';
 const restoreMap=()=>{markerPrefs();if(SET.streetScale!=null)roadLabels()};
 if(map.loaded())restoreMap();else map.once("load",restoreMap);
 state.people.forEach(p=>balance(p));
 const stat=$("stat"),box=el("div");box.id="mainHUD";$("top").append(box);
 const toggle=()=>{$("top").classList.toggle("minimal",!!SET.collapse);stat.title=SET.collapse?"Expand toolbar":"Collapse toolbar"};
 stat.tabIndex=0;stat.setAttribute("role","button");stat.onclick=()=>{SET.collapse=!SET.collapse;toggle();save()};
 stat.onkeydown=e=>{if(e.key==="Enter")stat.click()};toggle();
 $("everyone").onclick=people;theme();hud();pins();blockPins();toolbar();window.addEventListener('resize',toolbar);
}
return {init,ownerFlight,excursion,plannedPlace,planTrip,departGroup,admitted,hours,farm,pawprints,apartments,unitOf,releaseUnit,rentDay,vacationLayout,readFarm,statsProfile,mapDetails,petFace,limitChips,speedLabel,card,extraSection,hud,settings,theme,tick,move,status,el,btn,page,close,thread,phone,chat,quick,retreats,inside,focus,people};
})();
window.LifeUI=Life;
Life.init();
