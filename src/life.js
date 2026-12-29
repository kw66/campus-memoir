// Local seasons, campus construction and market visits.
const seasonNames={spring:"春日",summer:"夏日",autumn:"金秋",winter:"冬日"};
const hourNames={dawn:"清晨",day:"白天",dusk:"黄昏",night:"夜晚"};
const climateIcon={dawn:"☼",day:"☀",dusk:"☼",night:"☾"};
const craftTypes={
  bench:{name:"休闲长椅",art:0,cost:1,h:44,detail:"在树荫下歇歇脚"},
  planter:{name:"花箱",art:1,cost:1,h:44,detail:"一小片四季花园"},
  lamp:{name:"太阳能路灯",art:2,cost:2,h:72,detail:"入夜点亮小径"},
  library:{name:"自助借书柜",art:3,cost:3,h:58,detail:"留一句话给后来的人"},
  coffee:{name:"咖啡吧",art:4,cost:4,h:85,upgrade:"咖啡店",detail:"随走访招待客人"},
  florist:{name:"鲜花摊",art:5,cost:4,h:85,upgrade:"花店",detail:"随走访招待客人"}
};
function normalizeLife(source={}) {
  const a=source && typeof source==="object"?source:{};
  const finite=(v,fallback=0)=>Number.isFinite(v)?Math.max(0,Math.floor(v)):fallback;
  const unique=(v,n)=>Array.isArray(v)?[...new Set(v.filter(s=>typeof s==="string"&&s.length<200))].slice(0,n):[];
  const invites={};
  for(const role of ["computing","teaching","other"]){
    const site=a.invites?.[role];
    if(typeof site==="string" && site.startsWith("site-") && site.length<200)invites[role]=site;
  }
  const items=[];
  for(const q of Array.isArray(a.items)?a.items:[]) {
    if(!q || typeof q.id!=="string" || !q.id || items.some(i=>i.id===q.id) || !Object.hasOwn(craftTypes,q.kind) ||
      !Number.isFinite(q.x)||!Number.isFinite(q.y))continue;
    items.push({id:q.id,kind:q.kind,x:q.x,y:q.y,level:q.level===2&&craftTypes[q.kind].upgrade?2:1,
      orders:finite(q.orders),visits:unique(q.visits,2),lastRoute:unique(q.lastRoute,2),
      guestId:typeof q.guestId==="string"?q.guestId.slice(0,200):"",
      lastPick:[0,1,2].includes(q.lastPick)?q.lastPick:-1,
      lastWish:[0,1,2].includes(q.lastWish)?q.lastWish:-1,
      line:typeof q.line==="string"?q.line.slice(0,100):""});
  }
  return {
    season:Object.hasOwn(seasonNames,a.season)?a.season:"autumn",
    hour:Object.hasOwn(hourNames,a.hour)?a.hour:"day",
    frames:normalizeFrames(a.frames),nook:normalizeNook(a.nook),
    stamps:unique(a.stamps,4).filter(k=>k==="book"||k==="chat"),
    lastShop:typeof a.lastShop==="string"?a.lastShop.slice(0,200):"",
    auto:a.auto===true,materials:finite(a.materials,5),items,invites,walked:unique(a.walked,4096),awards:unique(a.awards,4096)
  };
}
function campusTime(t=new Date(),auto=false){
  const life=state.gameData.life;
  if(!auto&&!life.auto)return {hour:life.hour,season:life.season};
  const h=t.getHours(),m=t.getMonth();
  return {hour:h<5||h>=19?"night":h<8?"dawn":h<17?"day":"dusk",season:["winter","spring","summer","autumn"][Math.floor((m+1)%12/3)]};
}
function timeScene(){
  const c=campusBlueprint();
  if(!c||state.editorEnabled||!state.gameData.life || !state.mapImage){climateScene=null;return null;}
  const {season,hour}=campusTime();
  const layout=campusFootprints(c);
  // Older original releases cached the autumn artwork as a WebP. Repaint
  // only a known built-in base in memory. The stored image, edited maps,
  // independent imports and all player coordinates remain byte-for-byte intact.
  const school=getSelectedSchool();
  const legacyArt=school.officialId===c.id && (school.artEdition||0)<CAMPUS_ART_EDITION &&
    [c.id+".webp",c.id+".png"].includes(school.mapImageName) && !!campusWays();
  if((season==="autumn"&&hour==="day" && !legacyArt) || layout.width!==state.mapNaturalSize.width ||layout.height!==state.mapNaturalSize.height){
    climateScene=null;return null;
  }
  const key=[c.id,season,hour].join("|");
  if(climateScene?.key!==key) {
    if(climateScene)climateScene.canvas.width=1;
    climateScene={key,campus:c,canvas:campusRaster(c,season,hour)};
  }
  return climateScene.canvas;
}
function tellTime() {
  const button=byId("timeButton"), c=campusBlueprint();
  if(!button)return;
  button.hidden=!c || state.editorEnabled || !state.mapImage;
  if(button.hidden)return;
  const {hour,season}=campusTime();
  const caption=seasonNames[season]+" · "+hourNames[hour];
  button.innerHTML='<i aria-hidden="true">'+climateIcon[hour]+'</i><span>'+caption+'</span>';
  button.title=caption+" · 切换时光";
  button.setAttribute("aria-label",button.title);
  document.body.dataset.hour=hour;
  document.body.dataset.season=season;
}
function syncDistrictName() {
  if(!state.mapImage || state.editorEnabled)return;
  const district=currentDistrict();
  if(!district)return;
  const compact=innerWidth<=360 || (innerWidth<520 && isInsideBuildingView());
  const caption=compact?district.area:district.key==="jimei"?"厦门理工 · 集美":"中科大 · "+district.area;
  if(byId("headerCampus").textContent!==caption)byId("headerCampus").textContent=caption;
}
function trackFootsteps() {
  if(!campusBlueprint()||isInsideBuildingView())return;
  syncDistrictName();
  const life=state.gameData.life;
  const {x,y}=state.gameData.player;
  const grid=getExplorationGridSize(state.mapNaturalSize.width,state.mapNaturalSize.height);
  const key=Math.floor(x/grid)+","+Math.floor(y/grid);
  if(life.walked.includes(key))return;
  life.walked.push(key);
  clearExplorationCache();
  updateExplorationProgressUi();
  markGameDirty({defer:true,keepExplorationCache:true});
}
function markWalkedAreas(gameData,cells,columns,rows){
  if(!campusBlueprint())return;
  for(const id of gameData.life.walked){
    const [x,y]=id.split(",").map(Number);
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=columns||y<0||y>=rows)continue;
    const cell=cells[y*columns+x];
    if(cell.valid)cell.lit=true;
  }
}

function openShuttle() {
  if(state.loadingSchool || localSave.importing || campusBlueprint()!==USTC_WORLD)return;
  stopWalking();
  const d=currentDistrict();
  const dialog=byId("shuttleDialog");
  const {sites}=readJourney();
  const layout=campusFootprints(USTC_WORLD);
  byId("stopList").innerHTML=USTC_DISTRICTS.map(c=>{
    const group=sites.filter(s=>districtForSite(s.id)===c);
    return `<button type="button" data-stop="${c.key}" class="campus-row" ${d===c?'aria-current="location"':""}>
      <i class="world-art ${c.theme}"></i><span><b>${c.area}</b><small>${c.tag} · 已到访 ${group.filter(s=>s.visited).length}/${group.length}</small></span>
      <em>${d===c?"回站点":"乘校车"}</em>${ink("next")}</button>`;
  }).join("");
  const c=byId("worldPreview"),g=c.getContext("2d");
  g.clearRect(0,0,c.width,c.height);
  const s=c.width/layout.width;
  c.height=Math.ceil(layout.height*s);
  underCampus(g,{x:0,y:0,scale:s},c.width,c.height);
  g.drawImage(timeScene()||state.mapImage,0,0,c.width,layout.height*s);
  g.strokeStyle="#fff7dc";g.lineWidth=7;g.lineJoin="round";
  for(const p of layout.links){
    const line=p.map(q=>({x:q.x*s,y:q.y*s}));
    traceShape(g,line,0,false);
    g.strokeStyle="#fff7dc";g.lineWidth=8;g.stroke();
    g.strokeStyle="#ae6033";g.lineWidth=4;g.stroke();
  }
  g.font='bold 25px "Microsoft YaHei", sans-serif';
  g.textAlign="center";g.textBaseline="middle";
  for(const z of layout.districts){
    const x=z.stop.x*s,y=z.stop.y*s;
    const active=d===z.d;
    rounded(g,x-54,y-21,108,43,21,active?"#155d4e":"#fffaf0");
    g.fillStyle=active?"white":"#185947";g.fillText(z.d.area,x,y);
  }
  dialog.showModal();
}
function bindCampusLife() {
  const choices=(field,items)=>Object.entries(items).map(([key,name])=>
    `<button type="button" data-${field}="${key}">${name}</button>`).join("");
  document.body.insertAdjacentHTML("beforeend",`
    <dialog class="field-dialog" id="shuttleDialog" aria-labelledby="shuttleTitle">
      <div class="field-head"><div><small>中国科学技术大学</small><h2 id="shuttleTitle">校园地图</h2></div>
       <button class="bare modal-x" id="shuttleClose" aria-label="关闭" type="button">${ink("close")}</button></div>
      <div class="config-body"><canvas id="worldPreview" width="878" height="470" aria-label="中科大从西向东依次为高新、西区、中区、东区，四区道路相通"></canvas>
       <p>四个校区可以步行或骑车往来。从高新东门向东，直达西区西门。想坐校车，点图上的校区或下方站点。</p>
       <div id="stopList"></div>
       <button class="bare" type="button" id="shuttleManage">${ink("folder")} 切换学校与存档</button>
      </div>
    </dialog>
    <dialog class="field-dialog" id="timeDialog" aria-labelledby="timeTitle">
      <div class="field-head"><div><small>校园时光</small><h2 id="timeTitle">想看什么时候的校园？</h2></div>
      <button class="bare modal-x" id="timeClose" aria-label="关闭" type="button">${ink("close")}</button></div>
      <div class="config-body">
        <div class="time-options seasons">${choices("season",seasonNames)}</div>
        <div class="time-options hours">${choices("hour",hourNames)}</div>
        <label><input type="checkbox" id="followClock"> 跟随设备的时间与季节</label>
        <p>只改变校园里的光线和草木。没有截止日，小店和朋友都等你。</p>
        <button id="timeDone" type="button" class="mem-button main">就看这时的风景</button>
      </div>
    </dialog>`);
  const shuttle=byId("shuttleDialog");
  byId("shuttleClose").onclick=()=>shuttle.close();
  byId("shuttleManage").onclick=()=>{shuttle.close();openSchoolDialog(true);};
  function goToStop(d){
    if(!d || !shuttle.open)return;
    shuttle.close();
    shuttleTo(d);
  }
  byId("stopList").onclick=e=>{
    const key=e.target.closest("[data-stop]")?.dataset.stop;
    goToStop(CAMPUS_PLANS.find(d=>d.key===key));
  };
  byId("worldPreview").onclick=e=>{
    const c=e.currentTarget,rect=c.getBoundingClientRect();
    // The overview uses object-fit:contain in short and landscape windows.
    const layout=campusFootprints(USTC_WORLD);
    const scale=Math.min(rect.width/c.width,rect.height/c.height);
    const x=e.clientX-rect.left-(rect.width-c.width*scale)/2;
    const y=e.clientY-rect.top-(rect.height-c.height*scale)/2;
    const unit=scale*c.width/layout.width;
    const p={x:x/unit,y:y/unit};
    const target=layout.districts.find(z=>Math.abs(z.stop.x*unit-x)<Math.max(22,54*scale) &&
      Math.abs(z.stop.y*unit-y)<Math.max(16,22*scale)) || layout.districts.find(z=>pointInPolygon(p,z.border));
    if(target)goToStop(target.d);
  };
  const time=byId("timeDialog");
  let pending=null;
  function refresh(){
    for(const k of ["season","hour"])for(const b of time.querySelectorAll(`[data-${k}]`))
      b.setAttribute("aria-pressed",String(pending[k]===b.dataset[k]));
    byId("followClock").checked=pending.auto;
  }
  byId("timeButton").onclick=()=>{
    stopWalking();
    pending={...campusTime(),auto:state.gameData.life.auto};
    refresh();time.showModal();
  };
  byId("timeClose").onclick=()=>time.close();
  time.onclick=e=>{
    const b=e.target.closest("button");
    if(!b)return;
    for(const k of ["season","hour"])if(b.dataset[k]){
      pending[k]=b.dataset[k];pending.auto=false;refresh();
    }
  };
  byId("followClock").onchange=e=>{
    pending.auto=e.target.checked;
    if(pending.auto)Object.assign(pending,campusTime(new Date(),true));
    refresh();
  };
  byId("timeDone").onclick=()=>{
    Object.assign(state.gameData.life,pending);
    time.close();tellTime();markGameDirty({keepExplorationCache:true});queueDraw();
  };
  setInterval(()=>{
    if(document.hidden||state.homeOpen||!state.gameData.life?.auto)return;
    tellTime();queueDraw();
  },60000);
}
let placing=null;
const EXPANSION_COST=4;
function workshopVisit(building,first) {
  if(!campusBlueprint())return "";
  const life=state.gameData.life;
  const messages=[];
  if(first&&!life.awards.includes(building.id)) {
    life.awards.push(building.id);
    life.materials++;
    messages.push("材料 +1");
  }
  // Each visit belongs to one counter. Shoppers in a previous save never
  // disappear, even if multiple stalls were waiting before this change.
  const shop=nextCounter(life);
  if(shop&&!shop.visits.includes(building.id)){
    shop.visits.push(building.id);
    if(shop.visits.length===2){
      life.lastShop=shop.id;
      const taken=new Set(life.items.filter(q=>q!==shop&&q.visits.length===2).map(q=>q.guestId));
      const friends=campusPeople().filter(p=>p.chat.length&&!isSelfPerson(p)&&!taken.has(p.id));
      shop.guestId=friends.length?friends[shop.orders%friends.length].id:"";
      messages.push(facilityName(shop)+"来客了");
    }
  }
  return messages.join(" · ");
}
function facilityName(item){
  const type=craftTypes[item.kind];
  return item.level===2&&type.upgrade?type.upgrade:type.name;
}
function facilityIcon(kind,level=1) {
  const id=craftTypes[kind].art+(level===2?2:0);
  return `<i class="craft-icon" style="background-position:${id%4*100/3}% ${Math.floor(id/4)*100}%"></i>`;
}
// All choices pay. A matching order and a different walk each earn a
// bonus. Compare sets of stops so reversing the same route is still a repeat.
function shopOrder(item,choice=0) {
  const wish=item.orders%(item.level+1);
  const varied=item.lastRoute?.length===2 && item.visits.length===2 &&
    item.visits.some(id=>!item.lastRoute.includes(id));
  const match=choice===wish;
  return {wish,match,varied,pay:item.level+Number(match)+Number(varied)};
}
function renderCraftMenu(box,focusId="") {
  const life=state.gameData.life;
  const item=life.items.find(q=>q.id===focusId);
  const byVisit=(a,b)=>b.visits.length-a.visits.length;
  const counter=nextCounter(life);
  const guest=item?.visits.length===2?lookupVisitor(item):null;
  const {wish,varied}=item?shopOrder(item):{};
  let order=0;
  const serveLabel=()=> "送上"+storeMenu[item.kind].goods[order]+" · 材料 +"+shopOrder(item,order).pay;
  const top=`<div class="stock"><strong>${ink("box")}材料 ${life.materials}</strong><span>首次到访新地点 +1</span></div>`;
  if(item) {
    const type=craftTypes[item.kind];
    const ready=item.visits.length>=2;
    const other=type.upgrade && counter && counter!==item;
    const status=ready?"合心意多得 1 份材料"+(varied?" · 换了路线 +1":"。"):other?
      "各家店轮流来客，下一站是"+facilityName(counter)+"。":
      item.visits.length?"再去一个不同的地方，就有客人来。":item.orders?"再走访两处，和上次换一处就能多得 1 份材料。":"走访两个不同的地点，就有客人来。";
    const upgrade=item.level===1 && type.upgrade;
    const worth=type.cost+(item.level===2?EXPANSION_COST:0);
    const messages={bench:"沿着椅背，阳光落在手心里。",lamp:"天黑以后，路上总会有盏灯。",planter:"有只小蜜蜂停在花尖上。",library:"夹一张便签，留给下一位借书的人。"};
    box.innerHTML=`${top}<button class="bare craft-back" type="button" data-page="craft">${ink("back")}全部布置</button>
      <div class="craft-focus">${facilityIcon(item.kind,item.level)}
        <div><small>${currentDistrict(item)?.area||""} · ${type.upgrade?"已招待 "+item.orders+" 位客人":"校园布置"}</small><h3>${facilityName(item)}</h3>
        <p>${type.upgrade?status:messages[item.kind]}</p></div></div>
      ${type.upgrade?(ready?visitorCard(item,guest,wish):thanksNote(item)):""}
      ${type.upgrade?`<button class="mem-button main wide" type="button" ${ready?'data-op="serve"':'data-page="routes"'}>${ink(ready?"spark":"trail")}${ready?serveLabel():"找一处去走走"}</button>
      ${upgrade?`<button class="mem-button wide" type="button" data-op="grow" ${life.materials<EXPANSION_COST?"disabled":""}>扩建为${type.upgrade} · ${EXPANSION_COST} 份材料</button><small>扩建会解锁第三款商品，每次招待的基础收入增加 1 份。</small>`:""}`:
      item.kind==="library"?`<textarea id="shopLine" rows="3" maxlength="100" placeholder="在书页上留言" aria-label="借书柜留言">${escapeHtml(item.line)}</textarea><button type="button" class="mem-button main wide" data-op="note">留下这张字条</button>`:""}
      <div class="mem-actions"><button type="button" class="mem-button" data-op="find">${ink("locate")}去看看</button>
      <button type="button" class="mem-button" data-op="move">${ink("pin")}挪位置</button></div>
      <details class="recycle"><summary>收起这处布置</summary><p class="book-sub">回收会清除这处布置的留言和经营记录，返还全部材料。</p>
        <button type="button" class="mem-button danger" data-op="recycle">确定回收 · 返还 ${worth} 份材料</button></details>`;
  } else {
    const rows=life.items.slice().sort(byVisit).map(q=>{
      const where=currentDistrict(q)?.area || "";
      const status=craftTypes[q.kind].upgrade?(q.visits.length===2?"有客来访":q===counter?"下一位客人 "+q.visits.length+"/2":"已开张"):"已放置";
      return `<button class="craft-row" type="button" data-focus="${escapeAttr(q.id)}">${facilityIcon(q.kind,q.level)}<span><b>${facilityName(q)}</b><small>${where} · ${status}</small></span>${ink("next")}</button>`;
    }).join("");
    box.innerHTML=`${top}
      ${rows?`<div class="craft-existing">${rows}</div>`:""}
      <p class="book-sub">选一件来制作，点地图上的空地摆放。可以免费挪动，也能回收材料。</p>
      <div class="craft-list">${Object.entries(craftTypes).map(([kind,d])=>
        `<button type="button" data-make="${kind}" ${life.materials<d.cost?"disabled":""}>${facilityIcon(kind)}
        <b>${d.name}</b><small>${d.detail}</small><em>${d.cost} 材料</em></button>`).join("")}</div>`;
  }
  box.scrollTop=0;
  box.onclick=e=>{
    const btn=e.target.closest("button");
    if(!btn || btn.disabled || state.gameData.life!==life)return;
    const {make,focus,op}=btn.dataset;
    if(!make&&!focus&&!op)return;
    e.stopPropagation();
    byId("journeyFeedback").textContent="";
    if(focus)return renderCraftMenu(box,focus);
    if(make)return beginPlacing(make);
    if(!item||!life.items.includes(item))return;
    if(op==="order"){
      const option=Number(btn.dataset.pick);
      if(!Number.isInteger(option)||option<0||option>item.level||item.visits.length!==2)return;
      order=option;
      for(const q of box.querySelectorAll("[data-pick]"))q.setAttribute("aria-pressed",String(btn===q));
      box.querySelector('[data-op="serve"]').innerHTML=ink("spark")+serveLabel();
      return;
    }
    if(op==="move")return beginPlacing(item.kind,item);
    if(op==="find"){
      byId("journeyDialog").close();
      if(isInsideBuildingView())exitBuilding();
      setSheet("half");
      setMoveTargetFromClick(item,null,true);
      return;
    }
    let message="";
    if(op==="serve"&&item.visits.length===2) {
      const name=guest?getPersonDisplayName(guest):"路过的同学";
      const menu=storeMenu[item.kind],product=menu.goods[order];
      if(guest)rememberMeeting(guest,"shop-"+item.id+"-"+order,"在你的"+facilityName(item)+"收到了"+product+"。");
      const receipt=shopOrder(item,order);
      item.lastRoute=item.visits.slice();
      item.lastPick=order;
      item.lastWish=wish;
      item.guestId="";
      item.visits=[];
      life.materials+=receipt.pay;
      item.orders++;
      message=name+(receipt.match?"很喜欢":"收下了")+product+" · 材料 +"+receipt.pay;
    }else if(op==="grow"&&item.level===1&&craftTypes[item.kind].upgrade&&life.materials>=EXPANSION_COST){
      item.level=2;life.materials-=EXPANSION_COST;message=facilityName(item)+"开张了";
    }else if(op==="note" && item.kind==="library"){
      item.line=byId("shopLine").value.trim();message="字条已夹在书里";
    }else if(op==="recycle"){
      life.materials+=craftTypes[item.kind].cost+(item.level===2?EXPANSION_COST:0);
      life.items.splice(life.items.indexOf(item),1);message="材料收好了";
    }else return;
    markGameDirty({keepExplorationCache:true});
    renderCraftMenu(box,item.id);
    byId("journeyFeedback").textContent=message;
    renderGamePanel({force:true});
    queueDraw();
  };
}
function canPlace(q,p) {
  const grid=campusWays();
  if(!grid)return "当前地图暂不支持摆放";
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return "点一下地图选择位置";
  const size=craftTypes[q.kind].upgrade?20:11;
  const i=grid.at(p);
  if(!grid.cost[i] || grid.space.get(grid.region[i])<500)return "选一处走得到的空地";
  if(grid.cost[i]===10)return "给路上留点空间，试试路边";
  for(const [dx,dy] of [[1,0],[-1,0],[0,.45],[0,-.45],[.6,.32],[-.6,.32],[.6,-.32],[-.6,-.32]]) {
    if(!grid.cost[grid.at({x:p.x+dx*size,y:p.y+dy*size})])return "离建筑或水面太近了";
  }
  if(behindCampusRoof(p,campusFootprints(campusBlueprint()).blocks,5))return "这里会被房顶挡住";
  if(distance(state.gameData.player,p)<size+16)return "给自己留点位置";
  for(const other of state.gameData.life.items){
    if(q.id!==other.id && Math.hypot(other.x-p.x,(other.y-p.y)*1.4)<size+(craftTypes[other.kind].upgrade?38:25))return "离其他布置太近了";
  }
  return "";
}
function aimPlacement(p) {
  if(!placing)return;
  placing.point={x:p.x,y:p.y};
  const error=canPlace(placing,placing.point);
  byId("buildPrompt").textContent=error || "点地图换位置，确定后再放下";
  byId("buildSet").disabled=!!error;
  queueDraw();
}
function setPlacementMode(active) {
  document.body.classList.toggle("is-placing",active);
  for(const n of document.querySelectorAll(".topbar,.info-panel"))n.inert=active;
  byId("buildTray").hidden=!active;
}
function endPlacement(){
  if(!placing)return;
  placing=null;
  setPlacementMode(false);
  setSheet("half");
  queueDraw();
}
function beginPlacing(kind,existing=null) {
  if(!campusBlueprint()||!Object.hasOwn(craftTypes,kind)||state.editorEnabled)return;
  if(!campusWays()){byId("journeyFeedback").textContent="自定义地图暂不支持摆放。";return;}
  if(!existing&&state.gameData.life.materials<craftTypes[kind].cost)return;
  byId("journeyDialog").close();
  if(isInsideBuildingView())exitBuilding();
  stopWalking();
  state.freeView=false;
  setGameNotice("");
  placing={game:state.gameData,id:existing?.id||"",kind,level:existing?.level||1};
  byId("buildName").textContent=facilityName(placing);
  setPlacementMode(true);
  byId("buildSet").textContent=existing?"移到这里":"放在这里";
  if(state.view.scale<.68){state.view.scale=.85;updateZoomReadout();}
  setSheet("mini");
  followPlayer();
  const player=state.gameData.player;
  for(let r=85;r<265;r+=14){
    for(let n=0;n<24;n++){
      const a=n*Math.PI/12;
      const p={x:player.x+r*Math.cos(a),y:player.y+r*Math.sin(a)*.56};
      if(!canPlace(placing,p))return aimPlacement(p);
    }
  }
  aimPlacement(player);
}
function confirmPlacement() {
  if(!placing || placing.game!==state.gameData || !placing.point || isInsideBuildingView())return;
  const {id,point,kind}=placing;
  if(canPlace(placing,point))return aimPlacement(point);
  const a=state.gameData.life;
  if(id){
    const found=a.items.find(q=>q.id===id);
    if(!found)return endPlacement();
    Object.assign(found,point);
  }else{
    const type=craftTypes[kind];
    if(a.materials<type.cost)return endPlacement();
    a.materials-=type.cost;
    a.items.push({id:createId("craft"),kind,...point,level:1,orders:0,visits:[],lastRoute:[],line:"",guestId:"",lastPick:-1,lastWish:-1});
  }
  const name=facilityName(placing);
  markGameDirty({keepExplorationCache:true});
  endPlacement();
  renderGamePanel({force:true});
  setGameNotice(name+"已放好 · 点它可以管理");
}
function bindWorkshop() {
  byId("mapFrame").insertAdjacentHTML("beforeend",`
    <div id="buildTray" hidden>
      <div><b id="buildName"></b><small id="buildPrompt" role="status"></small></div>
      <button type="button" id="buildCancel" class="bare">取消</button>
      <button type="button" id="buildSet" class="mem-button main">放在这里</button>
    </div>`);
  byId("buildSet").onclick=confirmPlacement;
  byId("buildCancel").onclick=endPlacement;
  document.addEventListener("keydown",e=>{
    if(!placing)return;
    if(e.key==="Escape"){e.preventDefault();endPlacement();}
    else if(e.key==="Enter" && e.target===document.body){e.preventDefault();confirmPlacement();}
  },true);
}
function drawFacilities(g){
  if(!campusBlueprint())return;
  const items=state.gameData.life.items;
  if(!placing&&!items.length)return;
  const image=actorArt("./assets/stalls.webp");
  const {hour}=campusTime();
  function paint(q,p,preview=false) {
    const spec=craftTypes[q.kind];
    const {x,y}=imageToScreen(p);
    const size=(spec.h+(q.level===2?24:0))*state.view.scale;
    if(x<-size || x>state.canvasSize.width+size || y<0 || y>state.canvasSize.height+size)return;
    const art=spec.art+(q.level===2?2:0);
    g.save();
    if(preview){
      g.beginPath();g.ellipse(x,y,size*.65,size*.26,0,0,2*Math.PI);
      g.strokeStyle=canPlace(q,p)?"#bc4024":"#216a41";g.fillStyle="#fffddbba";g.lineWidth=3;g.setLineDash([6,4]);g.fill();g.stroke();
      g.globalAlpha=.87;
    }else footShadow(g,x,y,size*.43);
    if((hour==="night"||hour==="dusk") && (q.kind==="lamp"||spec.upgrade)){
      const glow=g.createRadialGradient(x,y-size*.5,1,x,y-size*.5,size*.94);
      glow.addColorStop(0,"#ffeb8bd4");glow.addColorStop(1,"#f8cf6b00");
      g.fillStyle=glow;g.fillRect(x-size,y-size*1.5,size*2,size*2);
    }
    figureFrame(g,image,4,2,art%4,Math.floor(art/4),x,y,size);
    if(!preview&&showMapAnnotations()&&q.visits.length===2){
      rounded(g,x-21,y-size-21,42,20,9,"#fff1b2");g.fillStyle="#8d4225";
      g.textAlign="center";g.font="bold 12px sans-serif";g.fillText("来客",x,y-size-7);
    }
    g.restore();
    if(!placing && size>13){
      const width=Math.max(29,q.kind==="lamp"?size*.42:size*.92),h=Math.max(27,size+(q.visits.length===2?22:0));
      const rect={x:x-width/2,y:y-h,w:width,h:h+3};
      markerBounds.push(rect);
      picks.push({...rect,title:"管理"+facilityName(q),open:()=>{
        showJourney("craft");renderCraftMenu(byId("journeyContent"),q.id);
      }});
    }
  }
  for(const q of items.slice().sort((a,b)=>a.y-b.y))if(q.id!==placing?.id)paint(q,q);
  if(placing?.point)paint(placing,placing.point,true);
}
// Wildlife belongs to a habitat, not the collision or progress layers.
const wildlifeKinds=[
  ["金鱼","尾巴一摆，湖面上散开一圈细细的涟漪。",24],
  ["天鹅","它慢慢收起脖子，低头理了理羽毛。",49],
  ["校园猫","橘子在晒太阳。它眯起眼睛，朝你甩了甩尾巴。",40],
  ["校园狗","小黄听见了你的脚步声，尾巴摇了起来。",43],
  ["树麻雀","小麻雀歪了歪头，扑棱着翅膀飞起来了。",27]
];
let natureScene=null;
let natureTimer=0;
function findHabitats(map,grid) {
  const residents=[];
  let seed=3027;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const add=(kind,a,b,area)=>residents.push({kind,a,b,area,offset:random()*23,period:5+random()*8,noticedUntil:0});
  function meetsBridge(p){
    for(const line of map.bridges)for(let j=1;j<line.length;j++){
      const a=line[j-1],b=line[j],u=b.x-a.x,v=b.y-a.y;
      const t=clamp(((p.x-a.x)*u+(p.y-a.y)*v)/(u*u+v*v||1),0,1);
      if(Math.hypot(a.x+t*u-p.x,a.y+t*v-p.y)<22)return true;
    }
    return false;
  }
  for(const {p} of map.waters) {
    const x=p.map(q=>q.x),y=p.map(q=>q.y);
    const l=Math.min(...x),r=Math.max(...x),t=Math.min(...y),b=Math.max(...y);
    if((r-l)*(b-t)<2100)continue;
    const spots=[];
    const inside=(x,y,pad)=>pointInPolygon({x,y},p)&&!meetsBridge({x,y})&&
      [[-pad,0],[pad,0],[0,-pad*.65],[0,pad*.65]].every(([u,v])=>pointInPolygon({x:x+u,y:y+v},p));
    for(let yy=t+10;yy<b;yy+=11) {
      let left=null;
      for(let xx=l+7;xx<=r+14;xx+=9){
        if(inside(xx,yy,12)){
          if(left===null)left=xx;
        }else if(left!==null){
          const width=xx-left-9;
          if(width>=20)spots.push({left,y:yy,width});
          left=null;
        }
      }
    }
    spots.sort((a,b)=>b.width-a.width);
    const lake=[];
    for(const q of spots){
      if(lake.length>=4 || lake.some(k=>Math.abs(k-q.y)<72))continue;
      const swan=!lake.length && q.width>53;
      const margin=swan?14:1;
      const a={x:q.left+margin,y:q.y},b={x:Math.min(q.left+q.width-margin,q.left+145),y:q.y};
      add(swan?1:0,a,b,p);lake.push(q.y);
      if(!swan && q.width>130 && inside(a.x+9,a.y+23,12) && inside(b.x-5,b.y+23,12) && inside((a.x+b.x)/2,a.y+23,12))add(0,{x:a.x+9,y:a.y+23},{x:b.x-5,y:b.y+23},p);
    }
  }
  const sites=map.districts?.map(z=>z.stop)||[map.point(map.c.spawn)];
  const spare=map.blocks.filter(v=>v.name&&["canteen","library","dorm","gym"].includes(v.kind));
  for(const v of spare) {
    const candidate={x:v.box.x+v.box.w*.5,y:v.box.y+v.box.h+36};
    if(!sites.some(q=>distance(q,candidate)<330))sites.push(candidate);
  }
  function open(v){
    if(!grid.cost[grid.at(v)])return false;
    return !map.blocks.some(b=>v.x>b.box.x-5&&v.x<b.box.x+b.box.w+5&&v.y>b.box.y-b.roof-7&&v.y<b.box.y+b.box.h+3);
  }
  for(const [i,site] of sites.entries()){
    for(const kind of (i<(map.districts?.length||1)?[2,3,4]:[2+i%3])) {
      for(let n=0;n<110;n++){
        const angle=random()*Math.PI*2,range=70+random()*(kind===2?96:226);
        const a={x:site.x+Math.cos(angle)*range,y:site.y+Math.sin(angle)*range};
        const b={x:a.x+(random()<.5?1:-1)*(28+random()*(kind===4?94:50)),y:a.y+(random()-.5)*41};
        if(!open(a)||!open(b)||!grid.clear(a,b)||distance(site,b)<60)continue;
        if(residents.some(q=>distance(a,q.a)<86 || distance(b,q.b)<76 || distance(a,q.b)<62))continue;
        add(kind,a,b,null);break;
      }
    }
  }
  return residents;
}
function residentPose(r,seconds) {
  const {a,b,kind,offset,period}=r;
  const t=seconds+offset;
  const phase=(t/period)%2;
  const left=phase>1,leg=left?phase-1:phase;
  const active=seconds<r.noticedUntil;
  const run=kind<=1?1:kind===4?.46:.64;
  const stopped=leg>=run;
  const v=left?1-Math.min(1,leg/run):Math.min(1,leg/run);
  const u=(1-Math.cos(v*Math.PI))*.5;
  const fly=kind===4&&(!stopped||active);
  const frame=kind===0?Math.floor(t*5)%4:
    kind===1?(stopped||active?3:Math.floor(t*.65)%4):
    kind===4?(fly?2:0)+Math.floor(t*(fly?9:2))%2:
    active?3:stopped?(Math.floor(t)%2===0?3:0):1+Math.floor(t*(kind===2?4:6))%2;
  return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,frame,flip:left!==(a.x>b.x),air:fly?Math.sin(Math.PI*u)*36+(active?9:0):0};
}

function drawCampusWildlife(ctx){
  const c=campusBlueprint();
  if(!c || placing || state.homeOpen || state.view.scale<.38)return;
  const grid=campusWays(),art=actorArt("./assets/campus-daily.webp");
  if(!grid||!art)return;
  if(natureScene?.grid!==grid){
    const map=campusFootprints(c);
    natureScene={grid,list:findHabitats(map,grid)};
  }
  const quiet=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const now=quiet?0:performance.now()/1000;
  const s=clamp(state.view.scale,.69,1.45);
  let visible=0;
  for(const r of natureScene.list) {
    const {kind}=r;
    const pose=residentPose(r,now);
    const q=imageToScreen(pose),h=wildlifeKinds[kind][2]*s;
    if(q.x<-h||q.y<0||q.x>state.canvasSize.width+h||q.y>state.canvasSize.height+h)continue;
    if(state.gameData.life.items.some(item=>distance(pose,item)<44))continue;
    const x=q.x,y=q.y-pose.air*s;
    ctx.save();
    if(kind<=1){
      ctx.strokeStyle="#d7fff59f";ctx.lineWidth=1.5;
      ctx.beginPath();ctx.ellipse(x,y-h*.09,h*.55,h*.11,0,0,Math.PI*2);ctx.stroke();
      if(kind===0)ctx.globalAlpha=.84;
    }else footShadow(ctx,x,q.y,h*.43);
    figureFrame(ctx,art,4,5,pose.frame,kind,x,y,h,pose.flip);
    ctx.restore();
    visible++;
    if(!showMapAnnotations()||distance(state.gameData.player,pose)*state.view.scale<48)continue;
    const size=Math.max(h,28);
    const rect={x:x-size/2,y:y-size,w:size,h:size};
    if(markerBounds.some(b=>rect.x<b.x+b.w && rect.x+size>b.x && rect.y<b.y+b.h && rect.y+size>b.y))continue;
    picks.push({...rect,title:wildlifeKinds[kind][0],open:()=>{
      if(!quiet)r.noticedUntil=performance.now()/1000+2;
      const night=campusTime().hour==="night";
      const line=night && kind===2?"橘子从树影里探出头，打了个小小的哈欠。":wildlifeKinds[kind][1];
      setGameNotice(line);
      wildlifeInvitation(r);
      queueDraw();
    }});
  }
  visible+=drawPassingFriends(ctx,grid,now,quiet);
  if(visible&&!quiet&&!natureTimer&&!state.manualStepping && !document.hidden) {
    natureTimer=setTimeout(()=>{
      natureTimer=0;
      if(!state.editorEnabled&&!isInsideBuildingView()&&!state.homeOpen && !document.hidden&&!state.gameLoopRunning && !document.querySelector("dialog[open]") && els.gameInfoPanel.hidden)queueDraw();
    },120);
  }
}

function nextCounter(life) {
  const shops=life.items.filter(q=>craftTypes[q.kind].upgrade);
  const offset=shops.findIndex(q=>q.id===life.lastShop)+1;
  const cyclic=shops.slice(offset).concat(shops.slice(0,offset));
  return cyclic.find(q=>q.visits.length===1)||cyclic.find(q=>q.visits.length===0);
}
function lookupVisitor(item){
  return item.guestId?campusPeople().find(p=>p.id===item.guestId&&!isSelfPerson(p)):null;
}
const storeMenu={
  coffee:{
    goods:["热拿铁","冰美式","桂花特调"],
    wishes:["刚从空调房里出来，想捧杯热的暖暖手。","一路骑过来，风吹得脸发烫。还有冰块吗？","上次从桂花树下走过，一直想尝尝那种香气。"],
    matching:["杯子捂在手心里，好暖和。我就坐这儿看一会儿来往的同学吧。","冰块碰杯壁的声音真好听。一路带到教室，刚好化了一半。","这就是那条路的味道！我想起树下那排挤满了人的长椅了。"],
    other:["奶泡上有一颗小小的心，我拍下来才舍得喝。","下课以后最喜欢听这个声音，冰块在杯子里哗啦一下。","这杯留在手上的香气，和校园里那条开满桂花的小路一样。"]
  },
  florist:{
    goods:["小雏菊","向日葵","满天星花束"],
    wishes:["想在工位上放点花。只有个小玻璃瓶，细细的几枝就好。","室友今天答辩，想送一朵大大的、明亮的花。","今晚社团去看星星。想带一整捧像星光一样的小花。"],
    matching:["正好三枝。明天坐下来，第一眼就能看见它们。","就是这朵！等会儿合照，远远地就能认出我们。","就算天上有云，今天我们也有星星看了。"],
    other:["花瓣像一小圈白裙子，我挑一朵夹在书页里。","原来向日葵的花心是这样一圈圈转的，像张小星图。","这一大捧，好像把操场上空的星星也带走了。"]
  }
};
function visitorCard(item,guest,wish){
  const name=guest?getPersonDisplayName(guest):"路过的同学";
  const menu=storeMenu[item.kind];
  const portrait=guest?personVignette(guest):campusFace("other");
  const goods=menu.goods.slice(0,item.level+1);
  return `<section class="counter-order">
    <div class="encounter">${portrait}<div><strong>${escapeHtml(name)}</strong>
      <p>${menu.wishes[wish]}</p></div></div>
    <div class="counter-choice">${goods.map((text,i)=>`<button type="button" aria-pressed="${i===0}" data-pick="${i}" data-op="order">${counterDrawing(item.kind,i)}<span>${text}</span></button>`).join("")}</div>
  </section>`;
}
function thanksNote(item){
  const menu=storeMenu[item.kind];
  if(!menu||!menu.goods[item.lastPick]||!item.orders)return "";
  const line=item.lastPick===item.lastWish?menu.matching[item.lastPick]:menu.other[item.lastPick];
  return `<div class="counter-letter">${counterDrawing(item.kind,item.lastPick)}
    <div><b>客人留下的字条</b><p>${line}</p></div></div>`;
}
function counterDrawing(kind,id) {
  let drawing="";
  if(kind==="coffee"){
    const dark=id===1,gold=id===2;
    const color=dark?"#703d2c":gold?"#db913a":"#c28a59";
    drawing=`<ellipse cx="42" cy="67" rx="29" ry="4" fill="#613e2226"/>
      <path d="M57 31 C84 24 78 55 59 52" fill="none" stroke="#976334" stroke-width="9"/>
      <path d="M57 31 C84 24 78 55 59 52" fill="none" stroke="#fff7db" stroke-width="5"/>
      <path d="M16 26 Q16 68 37 66 L45 66 Q65 67 64 26" fill="${gold?"#f4ba51":dark?"#a1ccc5":"#57a38a"}" stroke="#745333" stroke-width="2"/>
      <path d="M21 34 Q22 52 30 57" fill="none" stroke="#fff8e48c" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="40" cy="26" rx="24" ry="11" fill="#fff9db" stroke="#865529" stroke-width="2"/>
      <ellipse cx="40" cy="27" rx="21" ry="8" fill="${color}"/>`;
    if(dark)drawing+='<g fill="#fffae7af" stroke="#fff5de" stroke-width="1.2"><rect x="25" y="24" width="12" height="8" transform="rotate(-13 25 24)" rx="3"/><rect x="44" y="20" width="12" height="8" transform="rotate(12 44 20)" rx="3"/></g>';
    else drawing+='<path d="M40 32 Q18 23 34 22 Q39 22 40 25 Q44 20 49 23 Q55 26 40 32" fill="#fff1c3"/><path d="M36 15 Q31 10 35 5 M45 16 Q41 11 45 7" fill="none" stroke="#a76e3e" stroke-width="2" stroke-linecap="round" opacity=".65"/>';
    if(gold)drawing+='<path d="M35 48l6-11 6 11-6 10z" fill="#fff7c3"/>';
  }else{
    drawing='<path d="M39 65Q41 38 15 24Q46 26 43 58Q48 30 67 26Q55 49 39 65" fill="#49805d" stroke="#376d57"/>';
    const stems=id===1?[[39,27,20]]:id===0?[[27,31,12],[49,21,13],[55,41,10]]:[[27,29,8],[37,16,7],[50,26,8],[63,18,5],[60,42,8],[40,35,8],[22,13,5]];
    for(const [x,y,r] of stems){
      drawing+=`<path d="M${x} ${y} L42 66" stroke="#4b765c" stroke-width="2"/>`;
      for(let i=0;i<9;i++)drawing+=`<ellipse cx="${x}" cy="${y-r*.54}" rx="${r*.26}" ry="${r*.53}" fill="${id===1?"#ffbf31":id===2?"#ffddd5":"#fffdf6"}" stroke="${id===1?"#e08a20":"#c59680"}" stroke-width=".8" transform="rotate(${40*i} ${x} ${y})"/>`;
      drawing+=`<circle cx="${x}" cy="${y}" r="${r*.43}" fill="${id===1?"#723522":"#ffb62a"}"/>`;
    }
    drawing+='<path d="M24 48L61 42L46 70H38Z" fill="#e8bb7b" stroke="#af7847"/><path d="M41 57Q20 46 29 61Q32 63 41 57Q56 48 53 58Q51 64 41 57M42 56L33 70M42 56L52 68" stroke="#bf5338" fill="none" stroke-width="3"/>';
  }
  return `<svg class="counter-art" aria-hidden="true" viewBox="0 0 84 75">${drawing}</svg>`;
}
