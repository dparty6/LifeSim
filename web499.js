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
 const b=el("button",on?"primary":"",label);b.type="button";b.onclick=run;parent.append(b);return b;
}
const dialog=el("dialog","life-box");
document.body.append(dialog);
let live=null;
function close(){live=null;dialog.close()}
dialog.addEventListener("close",()=>{if(!dialog.open)live=null});
function page(title,back){
 live=null;
 const header=el("header"),body=el("div","life-content");
 if(back)btn(header,"Back",back);
 header.append(el("strong","",title));btn(header,"Done",close);
 dialog.replaceChildren(header,body);
 if(!dialog.open)dialog.showModal();
 body.scrollTop=0;
 return body;
}
function list(title,items,render,back){
 const body=page(title,back),input=el("input"),box=el("div","life-content");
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
function hud(){
 const p=personById(state.mainId),box=$("mainHUD");
 if(!box)return;
 if(!p){box.hidden=true;box.style.display="none";return}
 box.style.display="flex";
 if(box.dataset.id!==String(p.id)){
  box.dataset.id=p.id;
  const label=el("div");label.append(el("strong"),el("small"));label.onclick=()=>focus(p);
  box.replaceChildren(portrait(p),label);
  btn(box,"Phone",()=>phone(p));btn(box,"Quick",()=>quick(p));
 }
 box.querySelector("strong").textContent=p.name+" · "+money(p.money);
 box.querySelector("small").textContent=statusText(p);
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
function card(p){
 const row=$("cact");if(!row)return;
 const actions=el("div","life-row");actions.style.marginTop="6px";
 btn(actions,"Phone",()=>phone(p),true);
 btn(actions,"Quick",()=>quick(p));
 btn(actions,"Inside",()=>inside(p));
 btn(actions,p.id===state.mainId?"Main · Clear":"Set main",()=>main(p),p.id===state.mainId);
 for(const b of actions.children)b.classList.add("ob");
 row.replaceWith(actions);
 if(CT.tab==="Status"){
  const t=el("div","thought",thought(p));t.id="mind499";$("cbody").prepend(t);
  for(const [id,key] of [["h","Eat"],["e","Rest"],["f","Play"],["hl","Health"]]){
   const bar=$("nb-"+id)?.closest(".need");if(!bar)continue;
   bar.setAttribute("role","button");bar.tabIndex=0;bar.onclick=()=>quick(p,key);
   bar.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();bar.click()}};
  }
 }
}
function inside(p){
 close();
 const v=p.getaway&&state.retreats?.find(h=>h.id===p.getaway.id);
 if(v&&p.getaway.phase==="stay")return openHomeInside(house(p,v));
 const resident=state.people.find(q=>q.home&&distM(q.home.lng,q.home.lat,p.lng,p.lat)<25);
 const z=state.places.filter(q=>piHas(q)&&distM(q.x,q.y,p.lng,p.lat)<45).sort((a,b)=>distM(a.x,a.y,p.lng,p.lat)-distM(b.x,b.y,p.lng,p.lat))[0];
 if(z&&(!resident||p.phase==="work"||p.phase==="visit"))return insideOpen(z);
 if(resident)return openHomeInside(resident);
 toast("No accessible interior at this location.");
}
function quick(p,key){
 const body=page("Quick · "+p.name),pins=p.quickPins||[];
 const actions={
  Phone:()=>phone(p),Locate:()=>focus(p),Inside:()=>inside(p),
  Home:()=>openHomeDlg(p),Schedule:()=>openCharCal(p),"Plan trip":()=>tripDlg(p),
  "Vacation homes":()=>retreats(p),Follow:()=>{following=following===p?null:p;if(following)focus(p)},
  Customize:()=>openCreate(p),Delete:()=>confirmDelete(p),
  Eat:()=>task(p,"Eat"),Rest:()=>task(p,"Rest"),Play:()=>task(p,"Play"),
  Health:()=>{select(p);toast(p.sickUntil>state.minutes?"Feeling sick. Rest at home.":"Health "+Math.round(p.health)+"%")},
  "Go home":()=>task(p,"Go home")
 };
 const suggested=key||(p.hunger<40?"Eat":p.energy<35?"Rest":p.fun<40?"Play":"Phone");
 body.append(el("small","","Pin up to four actions. Home activities include travel time."));
 if(p.homeTask)btn(body,"Cancel · "+p.homeTask.name,()=>{delete p.homeTask;p.route=null;save();quick(p)});
 for(const name of new Set([...pins,suggested,...Object.keys(actions)])){
  if(!Object.hasOwn(actions,name))continue;
  const row=el("div","life-row");body.append(row);
  btn(row,name==="Follow"&&following===p?"Stop following":name,()=>{close();actions[name]()},name===suggested).style.flex="1";
  if(name!=="Delete")btn(row,pins.includes(name)?"Unpin":"Pin",()=>{
   p.quickPins=pins.includes(name)?pins.filter(k=>k!==name):[...pins,name];save();quick(p,key)
  },pins.includes(name)).disabled=pins.length>=4&&!pins.includes(name);
 }
}
function task(p,name){
 if(!p.home||p.trip||p.tour||p.resp||p.getaway||p.stay)return toast("A home and a free character are needed.");
 if(name==="Eat"&&!(p.meals>0)&&p.money<5)return toast("A meal costs $5.");
 p.homeTask={name};p.route=null;save();toast("Heading home · "+name);
}
function move(p,dt){
 if(p.getaway)return travel(p,dt);
 const t=p.homeTask;if(!t||p.trip||p.tour||p.stay)return false;
 if(!p.home){delete p.homeTask;return false}
 p.asleep=p.toBed=false;
 if(!t.end){
  if(!walkHome(p,dt))return true;
  if(t.name==="Go home"){delete p.homeTask;return true}
  if(t.name==="Eat"&&p.meals>0)p.meals--;else if(t.name==="Eat"){if(p.money<5){delete p.homeTask;return false}p.money-=5}
  t.end=state.minutes+({Eat:20,Rest:60,Play:30}[t.name]||20);
 }
 if(state.minutes>=t.end){
  const k={Eat:"hunger",Rest:"energy",Play:"fun"}[t.name];if(k)p[k]=Math.min(100,p[k]+45);
  delete p.homeTask;save();
 }
 return true;
}
function status(p){
 if(p.getaway)return ({out:"Going to ",stay:"Staying at ",back:"Heading home from "})[p.getaway.phase]+p.getaway.name;
 if(p.homeTask)return !p.homeTask.end?"Heading home":({Eat:"Eating",Rest:"Resting",Play:"Playing"})[p.homeTask.name];
}
function phone(p){
 const body=page(p.name+"’s phone"),grid=el("div","life-grid");body.append(grid);
 const unread=(state.threads||[]).filter(t=>t.ids.includes(p.id)&&!t.mute?.includes(p.id)&&t.unread?.includes(p.id)).length;
 btn(grid,"Messages"+(unread?" · "+unread:""),()=>inbox(p),true);
 btn(grid,"Calendar",()=>{close();openCharCal(p)});
 btn(grid,"Quick actions",()=>quick(p));
 btn(grid,"Vacation homes",()=>retreats(p));
 btn(grid,"Plan trip",()=>{close();tripDlg(p)});
 btn(grid,"Cloud saves",()=>CloudMenu.open());apps(p,grid);
 body.append(el("h3","","On my mind"),el("p","",thought(p)));
}
function apps(p,grid){
 const back=()=>phone(p),open=fn=>()=>{close();fn(p)},screen=name=>page(name,back);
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
     for(const c of [p,q])c.fun=Math.min(100,c.fun+4);
     post(q,thread([p.id,q.id]),"We caught up on the phone.");save();
     line(screen("Calls"),"Call completed",p.name+" and "+q.name+" caught up.");
    },true)
   });
   item.prepend(portrait(q));
  },back);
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
 function pets(){
  const b=screen("Pets");
  btn(b,"Adopt a pet",open(adoptDlg));
  for(const pet of petsOf(p)){
   const box=line(b,pet.name,"Fed "+Math.round(100*pet.hunger)+"% · Happy "+Math.round(100*pet.happy)+"%");
   if(homeDist(p)<30&&!p.getaway){
    btn(box,"Feed · $3",()=>{if(p.money<3||pet.hunger>=1)return;p.money-=3;pet.hunger=1;save();pets()}).disabled=p.money<3||pet.hunger>=1;
    btn(box,"Play",()=>{pet.happy=1;p.fun=Math.min(100,p.fun+5);save();pets()}).disabled=pet.happy>=1;
   }
  }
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
  if(album)for(const t of state.threads||[])if(t.ids.includes(p.id))for(const m of t.log)if(m.photo&&personById(m.by)){
   const box=line(b,personById(m.by).name,when(m.at));box.prepend(portrait(personById(m.by)));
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
  b.append(el("h3","","Nearest stops"));
  for(const {q,d} of near)btn(b,q.name+" · "+(d>1000?(d/1000).toFixed(1)+" km":Math.round(d)+" m"),()=>locate(q.x,q.y));
  if(!near.length)b.append(el("p","","Add stops using the map builder."));
  for(const [kind,lines] of [["Train",railLines()],["Bus",state.busLines||[]],["Ferry",state.ferry?.routes||[]]]){
   if(!lines.length)continue;b.append(el("h3","",kind));
   lines.forEach((l,i)=>btn(b,(l.name||kind+" "+(i+1))+" · "+(l.stops||l.piers).length+" stops",()=>{
    const box=page(l.name||kind,transit);
    for(const idx of l.stopIdx||l.stops){
     const [x,y]=l.pts[idx]||[];if(!Number.isFinite(x))continue;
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
  btn(b,"Vacation homes",()=>retreats(p));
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
 function music(){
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
  }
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
   const box=line(b,song.title,when(song.recorded)+" · "+song.tempo+" BPM");
   btn(box,"Play",()=>listen(song));
   btn(box,"Remove",()=>{if(confirm("Remove this recording?")){songs.splice(songs.indexOf(song),1);save();music()}});
  }
 }

 for(const [name,action] of Object.entries({Music:music,Autonomy:autonomy,Contacts:()=>directory(),Calls:calls,Planner:planner,Romance:romance,Bank:bank,Order:order,Pets:pets,Homes:homes,Life:life,Feed:feed,Journal:()=>journal(),Gallery:()=>journal(true),Transit:transit,Town:()=>{close();$("statb").click()}}))btn(grid,name,action);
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
 const b=page("Messages",()=>phone(p)),row=el("div","life-row");b.append(row);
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
 const m={by:p.id,at:state.minutes,text,quote,photo,react:{}};
 t.log.push(m);if(t.log.length>150)t.log.shift();
 t.unread=t.ids.filter(id=>id!==p.id);
 if(live?.t===t)live.draw();
}
function respond(q,p,text,t){
 const x=text.toLowerCase().replace(/[’']/g,"").trim(),r=relBetween(p,q);
 const partner=r&&["SPOUSE","PARTNER"].includes(r.k),near=distM(p.lng,p.lat,q.lng,q.lat)<35;
 const outgoing=q.traits?.includes("OUTGOING"),working=q.phase==="work";
 let choices;
 if(/stop joking|cut it out|too far|hurt my feelings|stop teasing/.test(x))choices=["I’m sorry. I’ll stop.","You’re right. I took it too far."];
 else if(/need (some |a little )?space|dont (want to|wanna) talk|not up for talking/.test(x))choices=["Okay. Take your time.","No pressure. I’m here later."];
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
 else if(/^(sup|hi+|hey+|hello|yo|how |whats up)/.test(x))choices=working?["At work. What’s up?","Got a minute. How are you?"]:partner?["Hey love, how’s your day?","Hey you. What’s up?"]:outgoing?["Hey! What are you up to?","Hey! Anything fun going on?"]:["Hey, how’s it going?","Hi! What’s up?","Hey there."];
 else if(/thank/.test(x))choices=["Anytime.","Of course!"];
 else choices=outgoing?["Tell me more!","And then what happened?"]:["What happened next?","How do you feel about that?","I’m listening."];
 return choices.find(s=>!t.log.slice(-10).some(m=>m.text===s))||choices[t.log.length%choices.length];
}
function chat(p,t){
 const b=page(title(p,t),()=>inbox(p)),tools=el("div","life-row"),feed=el("div","thread"),info=el("small"),form=el("form"),input=el("input");
 let quote="";
 for(const [k,label] of [["pins","Pin"],["mute","Mute"]]){
  const x=btn(tools,t[k].includes(p.id)?"Un"+label.toLowerCase():label,()=>{
   if(t[k].includes(p.id))t[k]=t[k].filter(id=>id!==p.id);else t[k].push(p.id);
   x.textContent=t[k].includes(p.id)?"Un"+label.toLowerCase():label;save()
  });
 }
 btn(tools,"Selfie",()=>send("Sent a selfie",true));
 input.placeholder="Message";input.maxLength=220;input.setAttribute("aria-label","Message");
 form.append(input,el("button","primary","Send"));b.append(tools,feed,info,form);
 function send(text,photo=false){
  text=text.trim();if(!text)return;
  post(p,t,text,quote,photo);input.value="";quote="";
  const others=t.ids.filter(id=>id!==p.id&&personById(id));
  if(others.length){
   const n=(t.turn||0)%others.length;t.turn=n+1;
   t.pending={by:p.id,to:others[n],due:state.minutes+2+Math.floor(Math.random()*5),text};
  }
  save();draw();input.focus();
 }
 form.onsubmit=e=>{e.preventDefault();send(input.value)};
 function draw(){
  t.unread=t.unread.filter(id=>id!==p.id);feed.replaceChildren();
  for(const m of t.log){
   const q=personById(m.by),bubble=el("div",m.by===p.id?"mine":"");
   bubble.append(el("small","",(q?.name||"Former resident")+" · "+dateText(m.at)+" · "+clockText(m.at)));
   if(m.quote)bubble.append(el("small","","↳ "+m.quote));
   if(m.photo&&q)bubble.append(portrait(q));
   bubble.append(el("div","",m.text));
   if(Object.keys(m.react).length)bubble.append(el("small","",Object.values(m.react).join(" · ")));
   bubble.tabIndex=0;bubble.setAttribute("role","button");
   bubble.onclick=()=>{
    info.replaceChildren();
    for(const choice of ["Reply","Love","Laugh","Like","Wow","Sad","Cancel"])btn(info,choice,()=>{
     if(choice==="Reply"){quote=(q?.name||"")+": "+m.text.slice(0,50);input.focus()}
     else if(choice!=="Cancel"){if(m.react[p.id]===choice)delete m.react[p.id];else m.react[p.id]=choice}
     draw();save()
    })
   };
   bubble.onkeydown=e=>{if(e.key==="Enter")bubble.click()};feed.append(bubble);
  }
  info.textContent=quote?"Replying · "+quote:t.pending?(state.speed===0?"Paused · resume for replies":(personById(t.pending.to)?.name||"Someone")+" is typing…"):"Tap a message to react or reply";
  if(quote)btn(info,"Cancel",()=>{quote="";draw()});
  feed.scrollTop=feed.scrollHeight;
 }
 live={t,draw};draw();
}
function tick(){
 hud();const t=$("mind499");if(t&&selected)t.textContent=thought(selected);
 if(!state.speed)return;
 for(const t of state.threads||[]){
  const m=t.pending;if(!m||m.due>state.minutes)continue;
  delete t.pending;const p=personById(m.by),q=personById(m.to);if(!p||!q)continue;
  post(q,t,respond(q,p,m.text,t));if(!t.mute.includes(p.id)&&live?.t!==t)toast("New message from "+q.name);save()
 }
 for(const p of state.people){
  balance(p);
  if(p.parcel&&!p.parcel.notified&&p.parcel.eta<=state.minutes){
   p.parcel.notified=true;toast(p.name+" · "+p.parcel.name+" delivered. Collect from Phone → Order.");
  }
 }
 departures();
}

function house(p,v){
 // Let the existing builder edit a different layout without moving the primary home.
 const proxy=Object.create(p);
 Object.assign(proxy,{home:{lat:v.lat,lng:v.lng},homeName:v.name,retreatKey:v.key});
 for(const key of ["money","debtDays"])Object.defineProperty(proxy,key,{get:()=>p[key],set:x=>p[key]=x});
 return proxy;
}
function retreats(p){
 const body=page("Vacation homes",()=>phone(p));
 body.append(el("p","","Adults can buy a cabin. Center the map on the exact location before buying. Stays and driving are free. Food is separate."));
 btn(body,"Buy at map center · Cabin · $1,200",()=>{
  const {lat,lng}=map.getCenter();
  const deal=page("Buy a vacation home",()=>retreats(p)),name=el("input");
  name.placeholder="Property name";name.maxLength=42;
  deal.append(el("p","",lat.toFixed(5)+", "+lng.toFixed(5)+" · Available "+money(p.money)),name);
  btn(deal,"Confirm purchase · $1,200",()=>{
   if(p.money<1200||p.age<18)return;
   const owned=(state.retreats||[]).filter(v=>v.owner===p.id);
   if(owned.length>=12||owned.some(v=>distM(v.lng,v.lat,lng,lat)<5)){
    deal.append(el("p","","You already own this site or have reached the limit of 12 vacation homes."));return;
   }
   const id=crypto.randomUUID();(state.retreats??=[]).push({id,key:"vac-"+id,owner:p.id,lat,lng,name:name.value.trim()||"Vacation home"});
   p.money-=1200;save();pins();retreats(p)
  },true).disabled=p.money<1200||p.age<18;
 });
 for(const v of state.retreats||[]){
  if(v.owner!==p.id)continue;
  body.append(el("h3","",v.name),el("small","",v.lat.toFixed(5)+", "+v.lng.toFixed(5)));
  const row=el("div","life-row");body.append(row);
  btn(row,"Locate",()=>{close();following=null;map.flyTo({center:[v.lng,v.lat],zoom:17})});
  btn(row,"Renovate",()=>{close();openHomeBuild(house(p,v))});
  btn(row,"Inside",()=>{close();openHomeInside(house(p,v))});
  if(v.plan){
   body.append(el("p","","Leaves "+dateText(v.plan.at)+" · "+clockText(v.plan.at)));
   btn(row,"Cancel stay",()=>{delete v.plan;save();retreats(p)});
  }else if(p.getaway?.id===v.id)btn(row,"Return together",()=>{for(const a of state.people)if(a.getaway?.id===v.id)a.getaway.phase="back";save();close()});
  else btn(row,"Stay",()=>book(p,v),true);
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
function book(p,v){
 const b=page(v.name,()=>retreats(p)),when=el("select"),days=el("select"),ids=[p.id],pets=[];
 ["Now","In one hour","Tomorrow at 8 AM"].forEach((s,i)=>when.add(new Option(s,i)));
 for(let i=1;i<=7;i++)days.add(new Option(i+" night"+(i>1?"s":""),i));
 b.append(el("h3","","Free owner stay"),when,days,el("h3","","Bring someone"));
 function check(a,arr){const label=el("label"),box=el("input");box.type="checkbox";label.append(box,document.createTextNode(" "+a.name));b.append(label);box.onchange=()=>box.checked?arr.push(a.id):arr.splice(arr.indexOf(a.id),1)}
 contacts(p).forEach(a=>check(a,ids));
 b.append(el("h3","","Pets"),el("small","","Pets staying home are automatically cared for."));
 (state.pets||[]).filter(a=>a.owner===p.id).forEach(a=>check(a,pets));
 btn(b,"Book free stay",()=>{
  const now=localAt(p.lat,p.lng);
  const at=state.minutes+[0,60,(Math.floor(now/1440)+1)*1440+480-now][+when.value];
  v.plan={at,days:+days.value,ids,pets};save();retreats(p)
 },true)
}
function departures(){
 for(const v of state.retreats||[]){
  const plan=v.plan;if(!plan||state.minutes<plan.at)continue;
  const party=plan.ids.map(personById);
  delete v.plan;
  if(party.some(p=>!p||p.trip||p.stay||p.tour||p.resp||p.getaway||!p.home)){
   toast("Stay cancelled. Each guest needs a home and must be available.");save();continue
  }
  for(const p of party){
   delete p.homeTask;p.route=p.doing=p.errand=null;p.asleep=p.toBed=false;
   p.getaway={id:v.id,name:v.name,phase:"out",days:plan.days,pets:plan.pets};
  }
  toast("Leaving for "+v.name);save()
 }
}
function travel(p,dt){
 const g=p.getaway,v=state.retreats?.find(h=>h.id===g.id);
 if(!v||!p.home){delete p.getaway;return false}
 if(g.phase==="out"&&walkTo(p,dt,v.lng,v.lat,"stay"+v.id)){
  g.phase="stay";g.until=state.minutes+g.days*1440;p.fun=100;
 }
 if(g.phase==="stay"){
  if(state.minutes>=g.until)g.phase="back";
  else if(blockOf(p).k==="SLEEP")p.energy=Math.min(100,p.energy+dt/5);
 }
 if(g.phase==="back"&&walkHome(p,dt)){delete p.getaway;p.route=null;save()}
 return true
}
function init(){
 state.people.forEach(p=>balance(p));
 const stat=$("stat"),box=el("div");box.id="mainHUD";$("top").append(box);
 const toggle=()=>{$("top").classList.toggle("minimal",!!SET.collapse);stat.title=SET.collapse?"Expand toolbar":"Collapse toolbar"};
 stat.tabIndex=0;stat.setAttribute("role","button");stat.onclick=()=>{SET.collapse=!SET.collapse;toggle();save()};
 stat.onkeydown=e=>{if(e.key==="Enter")stat.click()};toggle();
 $("everyone").onclick=people;theme();hud();pins();buildChips();
}
return {init,card,hud,settings,theme,tick,move,status,el,btn,page,close,thread,phone,chat,quick,retreats,inside,focus,people};
})();
Life.init();
window.LifeUI=Life;
