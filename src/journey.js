// Earn stamps through play. Collections, uploads and network settings are independent.
// Stamps are milestones. Removing a contact, picture or notebook entry must
// remove its contents without undoing the fact that the action happened.
function grantStamp(game,key) {
  if(!game.life.stamps.includes(key))game.life.stamps.push(key);
}
function learnExistingStamps(game) {
  for(const b of Object.values(game.buildings)){
    if(!b.rooms?.length)continue;
    grantStamp(game,"book");
    if(b.rooms.some(r=>r.people.some(p=>p.chat.some(m=>m.from==="person")&&p.chat.some(m=>m.from==="me")))){
      grantStamp(game,"chat");return;
    }
  }
}

function readJourney({afterChat=false}={}) {
  const game=state.gameData;
  const inside=game.location.kind==="building";
  const sites=[];
  for (const region of getSelectedEditData().structureRegions) {
    if (!region.id || region.visible===false || !isInteractiveStructureType(region.type) || !canStructureUseEntrance(region.type)) continue;
    const bounds=getRegionLabelBounds(getRegionAreas(region));
    if (!bounds) continue;
    const center={x:(bounds.left+bounds.right)/2,y:(bounds.top+bounds.bottom)/2};
    const building=game.buildings[region.id];
    const visited=!!(building?.visitedAt || building?.rooms?.length);
    const title=getBuildingDisplayName(region,building);
    const near=state.currentNearbyBuildingIds.includes(region.id);
    const here=inside && region.id===game.location.buildingId;
    sites.push({region,id:region.id,building,title,center,near,here,visited,d:distance(center,game.player)});
  }
  sites.sort((a,b)=>a.d-b.d);
  const visited=sites.filter(s=>s.visited).sort((a,b)=>(a.building.visitedAt||a.building.createdAt).localeCompare(b.building.visitedAt||b.building.createdAt));
  const rooms=visited.flatMap(s=>s.building.rooms);
  const chatted=afterChat || game.life.stamps.includes("chat") || rooms.some(r=>r.people.some(p=>p.chat.some(m=>m.from==="person") && p.chat.some(m=>m.from==="me")));
  const goalCount=Math.min(3,sites.length);
  const spots=game.photoSpots;
  const goals=sites.length ? [
    ["door","初次到访","到访校园里的一处地方",visited.length>0],
    ["book","我的角落","选一处场所",rooms.length>0 || game.life.stamps.includes("book")],
    ["chat","打个招呼","和一位人物聊聊",chatted],
    ...(goalCount>1 ? [["trail","校园漫游",`到访不同的地方  ${Math.min(visited.length,goalCount)} / ${goalCount}`,visited.length>=goalCount]] : [])
  ] : [
    ["pin","初次打卡","记下一个地点",spots.length>0],
    ["pencil","我的角落","给打卡点取个名字",spots.some(s=>s.name?.trim())]
  ];
  const done=goals.filter(g=>g[3]).length;
  const step=goals.findIndex(g=>!g[3]);
  const here=sites.find(s=>s.here);
  const unvisited=sites.filter(s=>!s.visited);
  const district=currentDistrict();
  const inDistrict=s=>!district || districtForSite(s.id)===district;
  const local=unvisited.filter(inDistrict);
  const localSites=sites.filter(inDistrict);
  const familiar=new Set(visited.map(s=>campusCategory(s.building,s.region)));
  const varied=local.find(s=>!familiar.has(campusCategory(s.building,s.region)) && s.d<740);
  const first=(!visited.length && local.find(s=>s.region.name===district?.first)) ||
    (district && step===3 && varied) || local.find(s=>s.near) || local[0] || unvisited[0];
  let site=first;
  let task="walk";
  const ready=campusBlueprint() && game.life.items.find(item=>craftTypes[item.kind].upgrade && item.visits.length===2);
  if (step<0) task=ready?"serve":campusBlueprint()?(game.life.items.length&&site?"walk":"craft"):"finish";
  else if (!sites.length) task=step===0?"check":"name";
  else if (step===1 || step===2) {
    // Continue in the district the player chose, including when leaving a
    // different campus halfway through the tutorial.
    site=here || localSites.find(s=>s.near) || localSites.find(s=>s.building?.rooms?.length) ||
      localSites.find(s=>s.visited) || localSites.find(s=>s.region.name===district?.first) || localSites[0] || first || visited[0];
    if (here) task=here.building.rooms.length?"meet":"room";
  }
  if (task==="walk" && site?.near) task="enter";
  const labels={
    serve:ready?"去"+facilityName(ready)+"招待客人":"",craft:game.life.items.length?"看看校园布置":"动手布置校园",finish:"收下校园明信片",check:"在这里打卡",name:"为打卡点取名",room:"选一处场所",
    meet:here?"去和"+roomGuide(here.building).name+"聊聊":"找人聊聊",walk:"去"+site?.title,enter:(["green","field"].includes(site?.region.type)?"去逛逛 · ":"进入")+site?.title
  };
  const to=districtForSite(site?.id);
  const crossing=task==="walk" && to && district && to!==district;
  const label=crossing ? "去"+to.area+" · "+site.title:labels[task];
  return {goals,sites,visited,unvisited,here,step,done,site,task,label,ready};
}

const shownStamps=new WeakMap();
function refreshJourneyBadge() {
  const j=readJourney();
  const button=byId("journeyButton");
  const count=byId("journeyCount");
  const previous=shownStamps.get(state.gameData);
  shownStamps.set(state.gameData,j.done);
  count.textContent=j.step<0?"✓":j.done+"/"+j.goals.length;
  if(previous<j.done && !state.homeOpen && !state.loadingSchool && !matchMedia("(prefers-reduced-motion: reduce)").matches){
    count.animate?.([{transform:"scale(1)"},{transform:"rotate(-7deg) scale(1.42)",offset:.38,color:"#d35325"},{transform:"scale(1)"}],{duration:520,easing:"ease-out"});
  }
  button.classList.toggle("complete",j.step<0);
  button.classList.toggle("awaiting-guest",!!j.ready);
  state.journeyHintId=["craft","serve","finish"].includes(j.task)?"":j.site?.id || "";
  button.title= j.step<0 ? "已集齐印章 · 到访 "+j.visited.length+" 处 · "+j.label : "下一步 · "+j.label;
  button.setAttribute("aria-label","旅程 "+count.textContent+"，"+button.title);
}

function newPostcardNotice(){
  setGameNotice("初识校园 · 印章集齐啦");
  const toast=byId("toast");
  const button=document.createElement("button");
  button.type="button";
  button.className="wild-invite earned-card";
  button.dataset.tag="看明信片";
  button.innerHTML=ink("spark")+"印章集齐啦";
  button.setAttribute("aria-label","印章集齐啦，查看校园明信片");
  toast.replaceChildren(button);
  clearTimeout(state.gameNoticeTimer);
  state.gameNoticeTimer=setTimeout(()=>{if(toast.contains(button))setGameNotice("");},6500);
  button.onclick=()=>{setGameNotice("");showJourney();};
}

function journeyShortcut() {
  const j=readJourney();
  if (j.step>=0 && j.step<3) return "";
  if(j.step<0 && campusBlueprint())return action("nextGoal",j.label,j.task==="craft"?"box":"trail","main wide");
  return action(j.step<0?"showJourney":"nextGoal",j.step<0?"领取校园明信片":"下一站 · "+j.label,
    j.step<0?"spark":"trail","main wide");
}

function walkToSite(site) {
  if (!site) return;
  if (site.here) { setSheet("half"); return; }
  if (isInsideBuildingView()) exitBuilding();
  if (state.currentNearbyBuildingIds.includes(site.id)) return visitBuilding(site.id);
  setSheet("half");
  setMoveTargetFromClick(site.center,site.region);
  if(guidedPath){nameTravel(site.title);setGameNotice("");}
  else if (state.moveTarget) setGameNotice("前往"+site.title+" · 点地图可以改道");
}

function advanceJourney() {
  const j=readJourney();
  if(j.task==="craft")return showJourney("craft");
  if(j.task==="serve"){
    showJourney("craft");
    renderCraftMenu(byId("journeyContent"),j.ready.id);
    return;
  }
  if (j.task==="finish") return showJourney();
  if (byId("journeyDialog").open) byId("journeyDialog").close();
  if (j.task==="room") {
    setSheet("full");
    byId("gamePanel").querySelector('[data-game-field="newRoomType"]')?.focus();
  } else if (j.task==="meet") {
    if (!getSelectedRoom()) selectRoom(j.here.building.rooms[0].id);
    meetSomeone();
  } else if (j.task==="check") {
    if (isInsideBuildingView()) exitBuilding();
    els.mapPhotoButton.click();
  } else if (j.task==="name") {
    const spot=state.gameData.photoSpots[0];
    if (state.currentNearbyPhotoSpotId!==spot.id) return setMoveTargetFromClick(spot);
    selectNearbyInteraction("photoSpot:"+spot.id);
    setSheet("full");
    els.gamePanel.querySelector('[data-game-field="photoSpotName"]')?.focus();
  } else walkToSite(j.site);
}

// Each entry targets the exact entity. A photo can be added from anywhere later.
function placeQuery(value) {
  return value.normalize("NFKC").toLowerCase().replace(/[\s·、]/g,"")
    .replace(/(高新|集美|东|西|中)校区/g,"$1区");
}
function matchPlace(query,area,...names) {
  if(!query)return true;
  const zone=placeQuery(area);
  const values=names.map(name=>placeQuery(name||""));
  const alias=zone==="高新区"||zone==="集美区"?zone.slice(0,-1):"";
  const rest=zone&&query.startsWith(zone)?query.slice(zone.length):
    alias&&query.startsWith(alias)?query.slice(alias.length):query;
  if(!rest)return true;
  return values.some(n=>n.includes(query) || n.includes(rest) || (zone+n).includes(query));
}
function recordCaption(r) {
  // Keep an author's photo title intact unless a second pin needs disambiguation.
  const namedPin=r.context.kind==="photoSpot" && !state.gameData.photoSpots.some(s=>s!==r.entity&&getPhotoSpotDisplayName(s)===r.title);
  return r.area&&!namedPin?r.area+" · "+r.title:r.title;
}
function recordedPlaces() {
  const records=[];
  const push=(entity,title,context,place="",icon="pin")=>{
    const photos=entity.photos || (entity.photo ? [entity.photo] : []);
    const zone=campusBlueprint() && (context.kind==="photoSpot"?currentDistrict(entity):districtForSite(context.buildingId));
    const area=zone?.area||"";
    if(area)place=area+" · "+place;
    records.push({entity,title,context,place,area,icon,photos,updatedAt:entity.updatedAt||entity.createdAt||""});
  };
  for (const spot of state.gameData.photoSpots) {
    push(spot,getPhotoSpotDisplayName(spot),{kind:"photoSpot",spotId:spot.id},spot.entranceFor?"建筑入口":"校园打卡");
  }
  for (const building of Object.values(state.gameData.buildings)) {
    if (!hasLitBuildingMemory(building)) continue;
    const region=getStructureRegionById(building.id);
    const title=getBuildingDisplayName(region,building);
    const buildingId=building.id;
    const kind=region?.type==="field"?"场地入口":region?.type==="green"?"景点入口":"建筑入口";
    push(building,title,{kind:"building",buildingId},kind,"building");
    for (const room of building.rooms) {
      const roomId=room.id;
      const roomName=getRoomDisplayName(room);
      const origin=title+" · "+roomName;
      push(room,roomName,{kind:"venue",buildingId,roomId},title===roomName?"场所":title,"door");
      room.spots.forEach((spot,i)=>push(spot,getInteriorSpotDisplayName(spot,i),{kind:"interiorSpot",buildingId,roomId,spotId:spot.id},origin));
      for (const p of room.people) push(p,getPersonDisplayName(p),{kind:"person",buildingId,roomId,personId:p.id},origin,"people");
      for (const item of room.items) push(item,item.name||"物品",{kind:"item",buildingId,roomId,itemId:item.id},origin,"box");
    }
  }
  const nook=state.gameData.life.nook;
  for(const r of records){
    if(nook && r.context.kind==="venue" && r.context.buildingId===nook.building && r.context.roomId===nook.room){
      r.nook=nook.key;
      r.place="常用座位 · "+r.place;
    }
  }
  return records.sort((a,b)=>Number(!!b.nook)-Number(!!a.nook)||b.updatedAt.localeCompare(a.updatedAt));
}

let journeyRecords=[];
let journeyTarget=null;

function showJourney(tab="steps") {
  if (!getSelectedSchool() || state.editorEnabled || localSave.importing) return;
  stopWalking();
  const dialog=byId("journeyDialog");
  const j=readJourney();
  if(byId("toast").querySelector(".earned-card"))setGameNotice("");
  byId("journeySchool").textContent=getSelectedSchool().name;
  dialog.dataset.theme=currentDistrict()?.theme || "original";
  byId("journeyTitle").textContent={places:"回访与补图",craft:"校园营造",routes:"想去哪儿？",frames:"校园画册"}[tab] || (j.step<0?"漫游手记":"漫游旅程");
  dialog.querySelector('[data-page="craft"]').hidden=!campusBlueprint();
  dialog.querySelector('[data-page="frames"]').hidden=!campusBlueprint();
  for (const b of dialog.querySelectorAll("[data-page]")) b.setAttribute("aria-pressed",String(b.dataset.page===tab));
  const content=byId("journeyContent");
  content.scrollTop=0;
  content.onclick=null;
  journeyRecords=[];
  if (tab==="places") {
    journeyRecords=recordedPlaces();
    content.innerHTML=journeyRecords.length ? `
      <div class="index-tools"><input type="search" id="journeyFilter" placeholder="找地点、人物或物品" aria-label="查找回忆">
      <label><input id="onlyEmpty" type="checkbox">还没放照片</label></div><div id="journeyRows"></div>` :
      `<div class="index-empty">${campusStamp(1)}<p>进楼或打卡后，就能从这里回来。<br>照片什么时候都可以补。</p></div>`;
    if (journeyRecords.length) {
      byId("journeyFilter").oninput=renderRecordedPlaces;
      byId("onlyEmpty").onchange=renderRecordedPlaces;
      renderRecordedPlaces();
    }
  } else if (tab==="frames" && campusBlueprint()) {
    renderFieldAlbum(content);
  } else if (tab==="craft") {
    renderCraftMenu(content);
  } else if (tab==="routes") {
    renderDestinationList(content,j);
  } else {
    if(j.step<0){
      const onward=campusBlueprint()?`<button type="button" id="followJourney" class="bare onward">${ink(j.task==="craft"?"box":"trail")}<span>${escapeHtml(j.label)}</span>${ink("next")}</button>`:"";
      content.innerHTML=`<section class="first-post">
        <div class="post-line"><strong>初识校园</strong><span>${j.sites.length?"已到访 "+j.visited.length+" 处 · ":""}${j.done} 枚印章</span></div>
        <div id="journeyPrint"></div>
        <div class="stamp-row">${j.goals.map(([icon,title,detail])=>`
          <div class="goal stamped" title="${detail}"><i>${ink(icon)}</i><strong>${title}</strong></div>`).join("")}</div>
        <button class="mem-button main wide" type="button" id="savePostcard">${ink("download")}保存明信片</button>
        ${onward}
      </section>`;
      void renderPostcard(j);
    }else{
      content.innerHTML=`
        <div class="stamp-progress"><div><span>已经收集</span>
          <b>${j.done}<small> / ${j.goals.length} 枚印章</small></b></div>
          <p>自由探索，集齐送一张校园明信片。<br>照片随时都可以补。</p></div>
        <div class="stamp-row">${j.goals.map(([icon,title,detail,done],i)=>`
          <div class="goal${done?" stamped":i===j.step?" current":""}"><i>${ink(icon)}</i>
            <span><strong>${title}</strong><small>${detail}</small></span>
            ${done?ink("check"):i===j.step?"<em>下一步</em>":""}</div>`).join("")}</div>
        <button class="mem-button main wide" type="button" id="followJourney">${ink("trail")}${escapeHtml(j.label)}</button>`;
    }
    if(byId("followJourney"))byId("followJourney").onclick=advanceJourney;
  }
  dialog.querySelector('[data-page="routes"]').hidden=!j.sites.length;
  if (!dialog.open) dialog.showModal();
}

function renderRecordedPlaces() {
  const q=placeQuery(byId("journeyFilter").value);
  const empty=byId("onlyEmpty").checked;
  const body=byId("journeyRows");
  body.innerHTML=journeyRecords.map((r,i)=>{
    if ((empty && r.photos.length) || !matchPlace(q,r.area,r.title,r.place)) return "";
    const canWalk=canRevisit(r);
    const icon=r.context.kind==="person"?personVignette(r.entity,{id:r.context.buildingId}):
      (r.context.kind==="item"&&giftArt(r.entity))||ink(r.icon);
    const canAdd=r.context.kind!=="person" || !r.photos.length;
    return `<div class="record-row">
      <button type="button" class="record-show" data-show="${i}" ${!r.photos.length&&!canWalk?"disabled":""}>
        ${r.photos.length?`<img alt="" loading="lazy" src="${escapeAttr(getPhotoUrl(r.photos[0]))}">`:icon}
        <span><b>${escapeHtml(r.title)}</b><small>${escapeHtml(r.place)}${r.photos.length?" · "+r.photos.length+" 张":""}</small></span>
      </button>
      ${canWalk?`<button type="button" class="bare" data-back="${i}" aria-label="回到${escapeAttr(recordCaption(r))}，${escapeAttr(r.place)}" title="回到这里">${ink("trail")}</button>`:""}
      ${canAdd?`<button type="button" class="bare" data-add="${i}" aria-label="给${escapeAttr(recordCaption(r))}补照片，${escapeAttr(r.place)}">${ink("photo")}${r.photos.length?"添加":"补图"}</button>`:""}</div>`;
  }).join("") || '<p class="book-sub">没有找到对应的回忆。</p>';
}


function canRevisit(r) {
  if(r.context.kind==="photoSpot")return true;
  const region=getStructureRegionById(r.context.buildingId);
  return !!region && region.visible!==false && isInteractiveStructureType(region.type) && canStructureUseEntrance(region.type);
}

function returnToRecord(r) {
  byId("journeyDialog").close();
  if (r.context.kind==="photoSpot") {
    if (isInsideBuildingView()) exitBuilding();
    setSheet("half");
    if (isPlayerCircleTouchingPhotoSpot(r.entity)) {
      selectNearbyInteraction("photoSpot:"+r.entity.id);
      state.freeView=false;followPlayer();queueDraw();
    } else setMoveTargetFromClick(r.entity);
    return;
  }
  const {buildingId,roomId,kind,personId,itemId,spotId}=r.context;
  const game=state.gameData;
  const site=readJourney().sites.find(s=>s.id===buildingId);
  const missing=()=>setGameNotice("找不到原来的位置，还可以在手记里查看和补图。");
  if(!site)return missing();
  if(!roomId)return walkToSite(site);
  const room=game.buildings[buildingId]?.rooms.find(q=>q.id===roomId);
  if(!room)return missing();

  function inside(){
    if(state.gameData!==game || !recordedPlaces().some(rec=>rec.entity===r.entity))return;
    if(!isInsideBuildingView()) {
      if(state.currentNearbyBuildingIds.includes(buildingId))visitBuilding(buildingId);
      else {
        const entrance=state.currentNearbyInteractionTargets.find(t=>t.kind==="photoSpot" &&
          getPhotoSpotEntrance(t.spot)?.buildingId===buildingId);
        if(!entrance)return missing();
        selectNearbyInteraction(entrance.key);
        enterFromActivePhotoSpot();
      }
    }
    if(game.location.buildingId!==buildingId)return missing();
    stopWalking();
    state.floorOverview=false;
    memoryUI.addRoom=false;
    selectRoom(roomId);
    if(kind==="interiorSpot"){
      const spot=room.spots.find(s=>s.id===spotId);
      if(!spot)return missing();
      const pos=clampInteriorPoint(spot);
      if(getInteriorCellForPoint(pos)?.room!==room)return missing();
      Object.assign(getInteriorPlayer(),pos);
      updateNearbyGameContext();
      selectInteriorInteraction("interiorSpot:"+roomId+":"+spotId);
    }else{
      selectInteriorInteraction("venue:"+roomId);
      if(personId)game.selectedPersonId=personId;
      if(itemId)game.selectedItemId=itemId;
      setRoomTab(personId?"people":itemId?"items":"room");
    }
    setSheet("half");
    markGameDirty({defer:true});
    setGameNotice("回到"+getRoomDisplayName(room)+(kind!=="venue"?" · "+r.title:""));
    // On a cold reload the furniture sheet can arrive several frames after
    // the room. Resolve this request against the real footprints once drawn.
    if(r.nook && campusBlueprint())state.seatReturn={room,key:r.nook};
    queueDraw();
  }
  if(site.here)return inside();
  walkToSite(site);
  if(isInsideBuildingView())inside();
  else if(state.moveTarget)state.arrivalAction=inside;
}

async function addJourneyPhotos(files) {
  const t=journeyTarget;
  journeyTarget=null;
  if (!files.length || !t || t.game!==state.gameData || t.school!==state.selectedSchoolId) return;
  const {entity,context}=t.record;
  if (!recordedPlaces().some(r=>r.entity===entity)) return;
  if (context.kind==="person" && entity.photo) return;
  const y=byId("journeyContent").scrollTop;
  const filter=byId("journeyFilter").value;
  const empty=byId("onlyEmpty").checked;
  byId("journeyDialog").close();
  await importPhotos(files,async picked=>{
    const photos=await filesToPhotoRecords(picked,context);
    if (t.game!==state.gameData || t.school!==state.selectedSchoolId) return;
    if (context.kind==="person") entity.photo=photos[0];
    else {
      entity.photos.push(...photos);
      if (context.kind==="photoSpot" || context.kind==="interiorSpot") entity.activeIndex=entity.photos.length-1;
      else entity.activePhotoIndex=entity.photos.length-1;
    }
    entity.updatedAt=new Date().toISOString();
    markGameDirty();
  });
  if (t.game!==state.gameData) return;
  showJourney("places");
  if (byId("journeyFilter")) {
    byId("journeyFilter").value=filter;
    byId("onlyEmpty").checked=empty;
    renderRecordedPlaces();
    byId("journeyContent").scrollTop=y;
  }
  byId("journeyFeedback").textContent=state.gameNotice;
}

function bindJourney() {
  document.body.insertAdjacentHTML("beforeend",`
    <dialog class="field-dialog" id="journeyDialog" aria-labelledby="journeyTitle">
      <div class="field-head"><div><small id="journeySchool"></small><h2 id="journeyTitle">漫游旅程</h2></div>
        <button type="button" class="bare modal-x" data-exit aria-label="关闭旅程">${ink("close")}</button></div>
      <nav class="book-tabs" aria-label="旅程">
        <button type="button" data-page="steps">集章</button>
        <button type="button" data-page="routes">选地点</button>
        <button type="button" data-page="frames">偶遇</button>
        <button type="button" data-page="craft">营造</button>
        <button type="button" data-page="places" aria-label="回访补图">回访</button>
      </nav>
      <div id="journeyContent"></div><div role="status" id="journeyFeedback"></div>
      <input hidden type="file" accept="image/*" id="journeyPhotoInput" multiple>
    </dialog>`);
  byId("journeyButton").onclick=()=>showJourney();
  const dialog=byId("journeyDialog");
  const input=byId("journeyPhotoInput");
  input.onchange=()=>{const files=Array.from(input.files); input.value=""; void addJourneyPhotos(files);};
  input.oncancel=()=>{journeyTarget=null;};
  dialog.onclose=()=>{
    if (dialog.open) return;
    journeyTarget=null;
    journeyRecords=[];
    byId("journeyContent").onclick=null;
    byId("journeyContent").replaceChildren();
    byId("journeyFeedback").textContent="";
  };
  dialog.onclick=e=>{
    const b=e.target.closest("button");
    if (!b) return;
    const d=b.dataset;
    byId("journeyFeedback").textContent="";
    if (b.hasAttribute("data-exit")) return dialog.close();
    if (d.page) return showJourney(d.page);
    if (d.walk) {
      dialog.close();
      if(getStructureRegionById(d.walk)?.type==="gate")return walkToCampusGate(d.walk);
      return walkToSite(readJourney().sites.find(s=>s.id===d.walk));
    }
    const r=journeyRecords[Number(d.show ?? d.add ?? d.back)];
    if (!r) return;
    if (d.add!=null) {
      journeyTarget={game:state.gameData,school:state.selectedSchoolId,record:r};
      input.multiple=r.context.kind!=="person";
      input.click();
    } else if (d.show!=null && r.photos.length) openViewer(r.photos,recordCaption(r),0,canRevisit(r)?()=>returnToRecord(r):null);
    else returnToRecord(r);
  };
}
// A local souvenir. The artwork is bundled, never fetched from a photo library.
async function renderPostcard(j) {
  const container=byId("journeyPrint");
  const save=byId("savePostcard");
  const school=getSelectedSchool();
  // Use the actual itinerary, including reprints after taking a shuttle.
  const stops=j.visited.slice(0,3);
  const districts=[...new Set(stops.map(s=>districtForSite(s.id)).filter(Boolean))];
  const united=campusBlueprint()===USTC_WORLD;
  const campus=united?districts[0]:currentDistrict();
  const heading=school.name+(united && campus?" · "+(districts.length>1?"校园漫游":campus.area):"");
  const route=j.sites.length ? stops.map(s=>s.title) : state.gameData.photoSpots.map(getPhotoSpotDisplayName);
  const last=stops.at(-1)?.building;
  const date=new Date(last?.visitedAt || last?.createdAt || Date.now());
  const stampDate=(Number.isNaN(date.valueOf())?new Date():date).toLocaleDateString("zh-CN").replaceAll("/",".");
  save.disabled=true;
  const c=document.createElement("canvas");
  c.width=1200; c.height=688;
  c.setAttribute("aria-label",heading+" · "+route.slice(0,3).join("、")+" · 校园漫游明信片");
  const ctx=c.getContext("2d");
  ctx.fillStyle="#fff8e7";ctx.fillRect(0,0,c.width,c.height);
  if (location.protocol==="file:" && campus) {
    // Export a taint-free game panorama even with file-origin restrictions.
    const canvas=campusRaster(campus);
    const p=campusFootprints(campus).point(campus.spawn);
    ctx.drawImage(canvas,clamp(p.x-572,0,canvas.width-1144),clamp(p.y-260,0,canvas.height-449),1144,449,28,28,1144,449);
    canvas.width=1;
  } else if (location.protocol==="file:") {
    // File origins can't export a canvas containing another local image.
    const grad=ctx.createLinearGradient(0,32,0,468);
    grad.addColorStop(0,"#87c6ca");grad.addColorStop(1,"#ffedb0");
    ctx.fillStyle=grad;ctx.fillRect(28,28,1144,449);
    ctx.fillStyle="#fff0be";ctx.beginPath();ctx.arc(863,181,105,0,Math.PI*2);ctx.fill();
    for (let i=0;i<7;i++) {
      const h=[170,217,135,188,147,110,176][i];
      rounded(ctx,55+157*i,470-h,157,h,2,i%2?"#bf774c":"#d7a069");
      for (let j=0;j<4;j++) for (let k=0;k<Math.floor(h/43);k++)
        rounded(ctx,68+157*i+34*j,490-h+43*k,23,27,2,"#fff1bb");
    }
    for (let i=0;i<30;i++) {
      ctx.fillStyle=i%2?"#517d59":"#87a759";
      ctx.beginPath();ctx.ellipse(56+37*i,452,30,24+i%4*14,0,0,Math.PI*2);ctx.fill();
    }
  } else {
    const art=new Image();
    art.src=campus?"./assets/postcards.webp":"./assets/postcard.webp";
    try {
      await art.decode();
      const w=campus?art.width/2:art.width, h=campus?art.height/3:art.height;
      const scenes=united && districts.length>1?districts:[campus];
      const col=(1144+8)/scenes.length-8;
      for(const [i,area] of scenes.entries()){
        const left=area?(area.art%2)*w:0,top=area?Math.floor(area.art/2)*h:0;
        const width=Math.min(w-5,(h-4)*col/449);
        const height=Math.min(h-5,width*449/col);
        const x=28+i*(col+8);
        ctx.drawImage(art,left+(w-width)/2,top+(h-height)/2,width,height,x,28,col,449);
        if(scenes.length>1){
          rounded(ctx,x+19,412,133,44,21,"#fff9e9ee");
          ctx.fillStyle="#154f42";ctx.font="bold 24px Microsoft YaHei,sans-serif";
          ctx.fillText(area.area,x+36,443);
        }
      }
    }
    catch {ctx.fillStyle="#bad8ce";ctx.fillRect(28,28,1144,449);}
  }
  if (!container.isConnected) return;
  ctx.fillStyle="#164e42";ctx.font="bold 58px STKaiti, KaiTi, serif";
  ctx.fillText(heading,58,562,836);
  ctx.fillStyle="#546954";ctx.font="32px Microsoft YaHei, sans-serif";
  const itinerary=route.slice(0,3).map(s=>Array.from(s).slice(0,11).join("")).join("   ·   ");
  ctx.fillText(itinerary,61,632,825);
  ctx.save();ctx.translate(1026,542);ctx.rotate(-.16);
  ctx.lineWidth=4;ctx.strokeStyle=ctx.fillStyle="#b64b2f";
  for (const r of [101,111]) {ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();}
  ctx.textAlign="center";
  ctx.font="bold 21px Microsoft YaHei";ctx.fillText("校 园 回 忆 录",0,-49);
  ctx.font="bold 39px STKaiti, KaiTi, serif";ctx.fillText("来过这里",0,12);
  ctx.strokeRect(-82,-32,164,61);
  ctx.font="bold 23px Arial";ctx.fillText(stampDate,0,61);
  ctx.restore();
  container.append(c);
  save.disabled=false;
  save.onclick=()=>{
    const link=document.createElement("a");
    try{link.href=c.toDataURL("image/png");}
    catch {byId("journeyFeedback").textContent="当前浏览器限制了图片导出，明信片还在手记中。";return;}
    link.download="校园回忆录-"+school.name.replace(/[\\/:*?"<>|]/g,"-")+".png";
    link.click();
  };
}
function renderDestinationList(container,j) {
  const united=campusBlueprint()===USTC_WORLD;
  const district=currentDistrict();
  // Road entrances can be destinations without adding buildings or stamps.
  const gates=united&&campusWays()?campusFootprints(USTC_WORLD).gates.map(({id,otherId})=>{
    const region=getStructureRegionById(id);
    const other=getBuildingDisplayName(getStructureRegionById(otherId),state.gameData.buildings[otherId]);
    return {id,title:getBuildingDisplayName(region,state.gameData.buildings[id]),gate:true,region,other};
  }):[];
  const selector=united?`<select aria-label="选择校区" id="routeZone"><option value="">全部校区</option>${USTC_DISTRICTS
    .map(d=>`<option value="${d.key}">${d.area}</option>`).join("")}</select>`:"";
  container.innerHTML=`<div class="index-tools route-tools">
    <input type="search" id="routeFilter" aria-label="按地点名称查找" placeholder="${united?"试试「东区 篮球场」":"找建筑、球场或广场"}">${selector}</div>
    <p class="book-sub" id="routeHint"></p><div id="routeList" class="destinations"></div>`;
  function render(){
    const query=placeQuery(byId("routeFilter").value);
    const zone=byId("routeZone")?.value;
    let sites=j.sites.concat(gates).filter(s=>!zone||districtForSite(s.id)?.key===zone);
    sites=sites.filter(s=>matchPlace(query,united?districtForSite(s.id)?.area||"":"",s.title,s.region.name,s.gate?"校门":""));
    if(united && !zone)sites.sort((a,b)=>Number(districtForSite(b.id)===district)-Number(districtForSite(a.id)===district));
    const hint=united?"沿路步行或骑车，想坐校车可点左上角校区名":"选一处走过去，到门口后可以进入";
    byId("routeHint").textContent=sites.length?`${sites.length} 处 · ${hint}`:zone?"这个校区里没有找到。试试切换到「全部校区」。":"没有找到，试试名称中的几个字。";
    byId("routeList").innerHTML=sites.map(s=>{
      const d=districtForSite(s.id);
      return `<button type="button" data-walk="${escapeAttr(s.id)}" ${s.here?"disabled":""}>
        ${s.gate?campusStamp(d.art):placeEmblem(getBuildingRule(s.building,s.region))}<span><b>${escapeHtml(s.title)}</b>
        <small>${d&&united&&!zone&&!s.gate?d.area+" · ":""}${s.gate?"通往"+escapeHtml(s.other):s.here?"就在这里":s.near?"就在附近":s.visited?"来过":"还没去过"}</small></span>${ink(s.here?"check":"next")}</button>`;
    }).join("");
    container.scrollTop=0;
  }
  byId("routeFilter").oninput=render;
  if(united)byId("routeZone").onchange=render;
  render();
}
