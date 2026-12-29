// Only the current place owns the photo selection. Browsing never enables delete.
const memoryUI = { edit:"", chosen:"", roomTab:"room", panel:"", album:null, addRoom:false, addRecord:false, recent:[], revealTab:false };
function action(name, label, icon = "", style = "", attrs = "") {
  return `<button type="button" class="mem-button ${style}" data-game-action="${name}" ${attrs}>${icon ? ink(icon) : ""}${escapeHtml(label)}</button>`;
}
function panelHeading(icon, title, tag) {
  return `<div class="section-kicker">${ink(icon)}${escapeHtml(tag)}</div><h2 class="mem-title">${escapeHtml(title)}</h2>`;
}
function renderEmptyGamePanelHtml() {
  const j=readJourney();
  const campus=currentDistrict();
  const scene=campus?.theme || "";
  const invitation=campus?.intro;
  const shops=state.gameData.life.items.filter(q=>craftTypes[q.kind].upgrade);
  const guide=j.step<0 && j.ready ?"小店里有人在等你。选一份招待，听听今天的新鲜事。":
    j.step<0 && campus && state.gameData.life.items.length && !shops.length?"去看看你布置的角落。想认识新朋友，也可以开间小店。":
    j.step<0?(campusBlueprint()?(shops.length?"挑条没走过的小路。到访不同的地方，会有客人来光顾你的小店。":"在喜欢的地方摆一张长椅，或开一家咖啡吧。每到访一处新地方都能收到材料。"):"印章集齐了，收下这张校园明信片吧。"):!j.sites.length?"在喜欢的地方打个卡，再给它取个名字。" :
    j.step===1?"回到楼里，挑一处你喜欢的角落，把它留在手记里。":
    j.step===2?"推门回去，和里面的人打声招呼。离线也能聊。":
    j.step===3?"已经走过 "+j.visited.length+" 个地方。再去一处新的地方看看吧。":
    invitation || "走到楼前，推门看看。喜欢的地方可以先记下，照片以后再补。";
  const count = countPhotos(state.gameData);
  const spots = state.gameData.photoSpots.filter(hasLitPhotoSpotMemory);
  const recent = memoryUI.recent = spots.filter(s=>s.photos.length).sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0,3);
  const lead = recent[0];
  const tallies = `<div class="tallies">
    <span><b>${count}</b>照片</span><span><b>${spots.length}</b>已打卡</span>
    <span><b>${j.visited.length}<small> / ${j.sites.length}</small></b>已到访地点</span></div>`;
  return `<section class="memory-page quiet${lead ? " returning" : ""}">
    <div class="section-kicker">${ink("compass")}漫游手记</div>
    <div class="notebook-head"><h2 class="mem-title">${lead ? "沿着照片，回去看看" : j.step<0?"来过的地方":j.goals[j.step][1]}</h2>
      <button type="button" class="walk-guide" data-game-action="guide" aria-label="打开漫游指南">${ink("book")}<span>指南</span></button></div>
    ${lead ? `<button type="button" class="journal-cover" data-game-action="recent" data-index="0">
      <img alt="" src="${getPhotoUrl(lead.photos[0])}"><span>${ink("pin")}<b>${escapeHtml(getPhotoSpotDisplayName(lead))}</b>
      <small>${lead.photos.length} 张</small>${ink("next")}</span></button>` :
      `<div class="opening">
        <div class="sketch ${scene}" aria-hidden="true"></div>
        <p class="aside-copy">${escapeHtml(guide)}</p>
      </div>`}
    ${action("nextGoal",j.label,j.step<0?"spark":"trail","main wide")}
    ${j.step<0 && campusBlueprint()?action("showJourney","查看校园明信片","book","text"):""}
    ${j.step<0?encounterLink():""}
    ${tallies}
    ${j.step>=0?encounterLink():""}
    ${lead ? `${recent.length>1 ? "<h3>最近打卡</h3>" : ""}${recent.slice(1).map((s,i)=>`
      <button class="recent-row" data-game-action="recent" data-index="${i+1}" type="button">
        <img alt="" src="${getPhotoUrl(s.photos[0])}"><span>${escapeHtml(getPhotoSpotDisplayName(s))}</span>
        <small>${s.photos.length} 张</small>${ink("next")}</button>`).join("")}` :
    ""}
    </section>`;
}

function placeHeading(icon, tag, nameField, name, placeholder, dateField, date, dateLabel, backTo=null) {
  const heading = backTo ? action("selectInteriorInteraction","返回"+backTo.label,"back","text",
    `data-interaction-key="${escapeAttr(backTo.key)}"`) : ink(icon)+escapeHtml(tag);
  return `<div class="place-heading">
    <div class="section-kicker${backTo ? " back-room" : ""}">${heading}</div>
    <label class="place-title" title="点击修改名称">
      <input type="text" data-game-field="${nameField}" aria-label="地点名称" autocomplete="off"
        value="${escapeAttr(name)}" placeholder="${escapeAttr(placeholder)}">${ink("pencil")}
    </label>
    <label class="place-date">${ink("calendar")}<span>${dateLabel}</span>
      <span class="date-picker"><time>${escapeHtml(date.replaceAll("-",".")) || "选择日期"}</time>${ink("down")}
        <input type="date" aria-label="${dateLabel}" data-game-field="${dateField}" value="${escapeAttr(date)}"></span>
    </label></div>`;
}

function interactionLinks(targets, current, actionName) {
  const links = targets.filter(t => t.key!==current?.key);
  if (!links.length) return "";
  return `<div class="nearby-links"><small>切换至</small>${links.map(t=>
    action(actionName,t.label,t.kind==="structure"?"building":t.kind==="venue"?"door":"pin","text",`data-interaction-key="${escapeAttr(t.key)}"`)).join("")}</div>`;
}

function memoryInput(field, label, value = "", type = "text", placeholder = "") {
  return `<label class="mem-field"><span>${label}</span><input class="game-input" data-game-field="${field}" type="${type}" value="${escapeAttr(value)}" placeholder="${escapeAttr(placeholder || label)}"></label>`;
}
function memorySelect(field, label, choices, current) {
  const values = current && !choices.includes(current) ? [...choices, current] : choices;
  return `<label class="mem-field"><span>${label}</span><select class="game-input" data-game-field="${field}">${renderOptions(values,current)}</select></label>`;
}
function photoTools(kind, name = "添加照片") {
  return `<div class="mem-actions">${action("upload"+kind+"Photo", name,"photo","main")}
    ${canUsePhotoSource("camera") ? action("capture"+kind+"Photo","拍照","camera") : ""}</div>`;
}

function placePhotos(entity, kind, title) {
  const photos = entity.photos || [];
  const key = kind+":"+entity.id;
  const organize = memoryUI.edit === key;
  const editId = { Spot: state.selectedSpotPhotoForEditId, InteriorSpot: state.selectedInteriorSpotPhotoForEditId, Building: state.selectedBuildingPhotoForEditId }[kind];
  const normal = ["Room","Item"].includes(kind);
  const active = normal ? (organize && memoryUI.chosen===getActivePhoto(entity)?.id ? memoryUI.chosen : "") : editId;
  const index = photos.findIndex(p=>p.id===active);
  const deletion = { Spot:"deletePhotoSpotSelected", InteriorSpot:"deleteInteriorSpotSelected", Building:"deleteBuildingPhoto", Room:"deleteRoomPhoto", Item:"deleteItemPhoto" }[kind];
  memoryUI.album = {photos, title, kind, key, index};
  if (!photos.length) {
    if (["Building","Room","Item"].includes(kind)) return `<div class="later-photo">${photoTools(kind,"补一张照片")}</div>`;
    const hint = kind==="Spot" ? "地点已记下，照片可以以后再补" : kind==="Building" ? "给这座建筑留张照片" :
      kind==="Room" ? "记录这里的模样" : "给这段回忆留张照片";
    return `<section class="place-album empty">
      <button type="button" class="empty-shot" data-game-action="addViaArt" aria-label="从相册添加照片">
        <img width="550" height="367" src="./assets/camera.webp" alt=""><span>${hint}</span></button>
      ${photoTools(kind)}</section>`;
  }
  const order = normal ? "" : `${action("move"+kind+"PhotoBackward","前移","back","",index <= 0 ? "disabled" : "")}
    ${action("move"+kind+"PhotoForward","后移","next","",index<0 || index>=photos.length-1 ? "disabled" : "")}`;
  const bar = organize ? `<div class="arrange"><div class="album-head">
    <strong>${index<0 ? "选择照片进行整理" : `已选第 ${index+1} 张`}</strong>${action("organize","完成","check","text")}</div>
    <div class="mem-actions">${order}${action(deletion,"删除照片","trash","danger",index<0?"disabled" : "")}</div></div>` :
    `<div class="album-head"><strong>${photos.length} 张照片</strong>
      ${photoTools(kind,"添加")}${action("organize","整理","pencil","text")}</div>`;
  const layout = photos.length===1 ? "single" : organize ? "" :
    photos.length===3 ? "trio" : photos.length===5 ? "five" : photos.length>5 ? "contact" : "";
  return `<section class="place-album${organize ? " sorting" : ""}">
    ${bar}<div class="memory-grid ${layout}" data-photo-list="${kind}">
      ${renderPhotoTileListHtml(photos,{action:"openTile",activeId:organize?active:"",selectedId:organize?active:"",showDate:photos.length===1})}
    </div></section>`;
}

function renderPhotoPanelHtml(spot) {
  if (!spot) return "";
  const title = getPhotoSpotDisplayName(spot);
  const destination = getEntranceBuildingForSpot(spot);
  const selected = getSelectedSpotPhotoForEdit(spot);
  const options = state.currentNearbyInteractionTargets.filter(t=>t.kind==="structure" && canStructureUseEntrance(t.region.type));
  const door = destination ? action("enterFromPhotoSpot","进入"+getBuildingDisplayName(destination.region,destination.building),"door","main wide") :
    options.length ? visitButton(options[0].region) : "";
  const link = !destination ? options.map(t=>{
    const candidate = getEntranceLinkCandidate(t.region);
    return candidate.canLink && candidate.spot.id===spot.id ?
      action("bindHere","设为"+t.label+"入口","pin","text",`data-id="${escapeAttr(t.id)}"`) : "";
  }).join("") : "";
  const controls = link + (destination ? action("unlinkPhotoSpotEntrance","解除入口关联","door","text",`data-spot-id="${escapeAttr(spot.id)}"`) : "") +
    (!spot.photos.length ? action("deletePhotoSpotSelected","删除打卡点","trash","danger text") : "");
  return `<section class="memory-page">${placeHeading("pin",destination?"建筑入口":"校园打卡","photoSpotName",spot.name,title,
      "photoSpotDate",getSpotPanelDateValue(spot),selected?"照片日期":"打卡日期")}
    ${door}${placePhotos(spot,"Spot",title)}
    ${controls ? moreOptions("打卡点管理",controls) : ""}</section>`;
}

function visitButton(region) {
  const building=state.gameData.buildings[region.id];
  return action("visitBuilding",(["green","field"].includes(region.type)?"去逛逛 · ":"进入")+getBuildingDisplayName(region,building),"door","main wide",`data-id="${escapeAttr(region.id)}"`);
}

function renderCampusInteractionHtml(region, building) {
  if (!region || !building) return "";
  const name = getBuildingDisplayName(region, building);
  const rule=getBuildingRule(building,region);
  const candidate=getEntranceLinkCandidate(region);
  const entries=getBuildingEntranceSpots(region.id);
  const canEnter = canStructureUseEntrance(region.type);
  const gate=!canEnter && campusGate(region.id);
  const other=gate && getStructureRegionById(gate.otherId);
  const selected=getSelectedBuildingPhotoForEdit(building);
  const intro = building.rooms.length ? `已有 ${building.rooms.length} 处场所 · ${building.rooms.reduce((n,r)=>n+r.people.length,0)} 位人物` :
    `可以去${rule.rooms.slice(0,3).join("、")}逛逛。`;
  return `<section class="memory-page building-entry">
    ${placeHeading(canEnter?"building":"trail",canEnter?rule.label:"校门","buildingName",name,canEnter?"建筑名称":"校门名称","buildingPhotoDate",getBuildingPanelDateValue(building),selected?"照片日期":"记录日期")}
    ${canEnter?`<div class="door-intro">${placeEmblem(rule)}<p>${intro}</p></div>${visitButton(region)}`:
      other?action("crossCampus","沿路去"+getBuildingDisplayName(other,state.gameData.buildings[other.id]),"trail","main wide",`data-id="${escapeAttr(other.id)}"`):
      `<p class="aside-copy">走到这里，点「打卡」就能记下位置。</p>`}
    ${candidate.canLink?action("linkPhotoSpotEntrance","将当前打卡点设为入口","pin","text"):""}
    ${placePhotos(building,"Building",name)}
    ${canEnter ? moreOptions("建筑与入口",buildingPurposeField(building)+
      entries.map(({spot})=>`<div class="entry-row">
        ${action("goEntrance",getPhotoSpotDisplayName(spot),"door","text",`data-id="${escapeAttr(spot.id)}"`)}
        ${action("unlinkPhotoSpotEntrance","解绑","","text",`data-spot-id="${escapeAttr(spot.id)}"`)}</div>`).join("")+
        (!entries.length && !candidate.spot?action("newSpot","在门口打卡","pin","text"):"")) : ""}
  </section>`;
}

function renderInteriorSpotPanelHtml(room, spot, index) {
  const name = getInteriorSpotDisplayName(spot,index);
  const venue = state.currentInteriorInteractionTargets.find(t=>t.kind==="venue");
  const icon = spot.kind==="人物" ? "people" : spot.kind==="物品" ? "box" : "";
  const entries = spot.kind==="人物" ? room.people : room.items;
  const label = entries.some(e=>e.name===name) ? "查看"+spot.kind : "添加"+spot.kind;
  return `<section class="memory-page">${placeHeading("pin",getRoomDisplayName(room),"interiorSpotName",spot.name,name,
      "interiorSpotDate",getInteriorSpotPanelDateValue(spot),getSelectedInteriorSpotPhotoForEdit(spot)?"照片日期":"记录日期",venue)}
    <div class="mark-choice">
      ${memorySelect("interiorSpotKind","标记为",INTERIOR_SPOT_KINDS,spot.kind)}
      ${icon ? action("recordEntity",label,icon,"text") : ""}
    </div>
    ${placePhotos(spot,"InteriorSpot",name)}
    ${spot.photos.length?"":moreOptions("拍照点管理",action("deleteInteriorSpotSelected","删除空拍照点","trash","danger text"))}</section>`;
}

function moreOptions(title, html, css="") {
  return `<details class="more-options ${css}"><summary>${ink("settings")}${title}${ink("down")}</summary>
    <div>${html}</div></details>`;
}

function roster(entries, selected, person) {
  const kind = person ? "Person" : "Item";
  const label = person ? "人物" : "物品";
  const sample = person ? "同学的名字" : "物品名称";
  const empty = person ? "在这里，你想遇见谁？" : "这里放点什么？";
  const long = entries.length>3 || entries.reduce((sum,e)=>sum+Array.from(e.name).length,0)>10;
  let choices = "";
  if (entries.length>1 || !selected) {
    choices = long ? `<label class="record-picker">${ink(person?"people":"box")}
      <select aria-label="切换${label}" data-game-field="jump${kind}">
        ${entries.map(e=>`<option value="${escapeAttr(e.id)}"${e===selected?" selected":""}>${escapeHtml(e.name)}</option>`).join("")}
      </select>${ink("down")}</label>` :
      `<div class="mem-chips">${entries.map(entry =>
        action("select"+kind, entry.name,"",entry===selected?"picked":"",`data-${kind.toLowerCase()}-id="${escapeAttr(entry.id)}" aria-pressed="${entry===selected}"`)).join("")}</div>`;
  }
  const add = !entries.length || memoryUI.addRecord;
  return `${!entries.length ? `<div class="roster-empty">${ink(person?"people":"box")}<strong>${empty}</strong></div>` :
    `<div class="roster">${choices || "<span></span>"}
      ${action("toggleRecord",add?"收起":"加"+label,add?"minus":"plus","text",`aria-expanded="${add}"`)}</div>`}
    ${add ? `<div class="mem-actions add-record"><input class="game-input" type="text" data-game-field="new${kind}Name"
      aria-label="新${label}" placeholder="${sample}" autocomplete="off" enterkeyhint="done">
      ${action("add"+kind,"添加"+label,"plus","main")}</div>` : ""}`;
}

function renderPersonPage(room, person) {
  const list = roster(room.people,person,true);
  if (!person) return list+roomEncounter(getSelectedBuildingMemory(),room);
  const showPhoto=person.photo && (person.usePortrait!==false || person.campusRole);
  const portrait=`<button class="portrait ${showPhoto?"":"initials"}" type="button" data-game-action="${showPhoto?"viewPerson":person.campusRole?"uploadPersonPhoto":"dressPerson"}"
    aria-label="${showPhoto?"查看人物照片":person.campusRole?"添加人物照片":"更换形象"}">${portraitElement(person)}${showPhoto?"":ink(person.campusRole?"camera":"people")}</button>`;
  const choose=room.people.length>1 || memoryUI.addRecord;
  return `${choose?list:""}<div class="profile">
    ${portrait}
    <div class="who"><label class="place-title"><input aria-label="名字" type="text" data-game-field="personName"
      value="${escapeAttr(person.name)}" autocomplete="off">${ink("pencil")}</label>
      ${memorySelect("personType","关系",PERSON_TYPES,person.type)}</div></div>
    <div class="mem-actions person-actions">${action("talk",person.chat.length?"继续聊天":"聊一聊","chat","main")}${action("friendNotes","记忆","book","text")}</div>
    <div class="friend-tools">${action("sayHello","打个招呼","spark","text",`title="离线问候"`)}${person.campusRole?"":action("dressPerson","换装","people","text")}${choose?"":action("toggleRecord","加人物","plus","text",'aria-expanded="false"')}</div>
    <label class="profile-note">${ink("pencil")}<textarea rows="1" data-game-field="personDescription" aria-label="印象"
      placeholder="记下一件小事">${escapeHtml(person.description)}</textarea></label>
    ${person.chat.length?`<button class="last-chat" type="button" data-game-action="talk"><span>${escapeHtml(person.chat.at(-1).text)}</span>${ink("next")}</button>`+journeyShortcut():""}
    ${moreOptions("人物资料",photoTools("Person",person.photo?"更换照片":"添加照片") +
      (isSelfPerson(person)?action("uploadPlayerPortrait","设置地图头像","people","text"):"") +
      action("deletePerson","移除人物","trash","danger text"),"profile-tools")}`;
}

function renderItemPage(room,item) {
  const add=!room.items.length||memoryUI.addRecord;
  const tools=add?`<div class="gear-picker">${Object.keys(ROOM_GEAR).filter(name=>name!=="无人机模型"||["computing","drone","lab"].includes(roomTheme(room))).map(name=>
    `<button type="button" data-game-action="addGear" data-gear="${name}">${gearIcon(name)}<span>${name}</span></button>`).join("")}</div>`:"";
  const list=roster(room.items,item,false)+tools;
  if (!item) return list;
  const choose=room.items.length>1||memoryUI.addRecord;
  return `${choose?list:""}<div class="item-name">${giftArt(item)}
    <label class="place-title"><input aria-label="名称" data-game-field="itemName" type="text"
      value="${escapeAttr(item.name)}">${ink("pencil")}</label>
    ${memorySelect("itemType","类型",ITEM_TYPES,item.type)}</div>
    <div class="mem-actions person-actions">${action("interactItem","看看这件物品","box","main")}${choose?"":action("toggleRecord","加物品","plus","text",'aria-expanded="false"')}</div>
    <label class="profile-note">${ink("pencil")}<textarea rows="1" data-game-field="itemDescription" aria-label="描述"
      placeholder="还记得它的来历吗？">${escapeHtml(item.description)}</textarea></label>
    ${placePhotos(item,"Item",item.name)}
    ${moreOptions("物品管理",action("deleteItem","删除物品","trash","danger text"))}`;
}

// A first visit starts in the actual playable scene. The optional name and
// building override are kept one step away, off the main path.
function previewWords(type,guide) {
  const note={
    寝室:"台灯还亮着，冰箱上空着一块。挑个喜欢的床位吧。",
    篮球场:"球架上还剩几个球。拿一个，去篮下试试手感。",
    羽毛球场:"球包里有两副拍子，正好够打一场。",网球场:"球网刚拉好，场边的长椅还留着空位。",
    游泳池:"池水在屋顶映出一道道亮纹，去看台边看看。",跑道:"红跑道绕着草坪。今天想从哪一圈开始？",
    观测台:"望远镜旁夹着一张星图，白天也能翻开看。",计算机工位:"双屏工位空着，旁边的小飞机正对着校园。",
    阅览室:"书页翻动的声音很轻。想找个窗边的座位吗？",
    食堂窗口:"刚出锅的香味飘过来，先找张桌子坐下吧。",
    咖啡吧:"面包刚出炉，靠窗的桌上放着一本书。",湖畔书吧:"在面向也西湖的窗边，挑个位置坐一会儿。",
    候诊大厅:"大厅里很安静，窗边备着饮用水。",储物区:"靠门的储物柜还空着，门外就是等候区。",
    查阅大厅:"从一张老照片里，能认出今天走过的路吗？",
    自定义:"给这里取一个名字，或者直接记作「我的角落」。"
  };
  return note[type] || (guide.remote?"这儿可以慢慢逛。给"+guide.name+"发条消息，问问附近有什么好玩的吧。":guide.rule.greeting);
}
function enterPreview(building) {
  stopWalking();
  const landing=roomArrival(null);
  building.interiorPlayer={x:landing.x*1000,y:landing.y*1000};
}
function updateFirstRoomPreview(type) {
  const panel=els.gamePanel.querySelector(".first-visit");
  if(!panel)return;
  enterPreview(getSelectedBuildingMemory());
  panel.querySelector("p").textContent=previewWords(type,roomGuide(getSelectedBuildingMemory()));
  if(type==="自定义")panel.querySelector("details").open=true;
}
function venueKicker(building,title,current){
  if(title!==current || !campusBlueprint())return title;
  const area=districtForSite(building.id)?.area;
  if(!area)return title;
  const role=campusCategory(building);
  return area+" · "+(["gym","basketball","tennis","badminton","swim"].includes(role)?"运动场地":role==="garden"?"校园景点":"已到访");
}
function firstRoomPreview(building,title,types,rule){
  const guide=roomGuide(building);
  const contact=guide.remote?"发消息":guide.rule.role;
  const heading=venueKicker(building,title,types[0]);
  return `<section class="memory-page inside">
    <div class="section-kicker">${ink("building")}${escapeHtml(heading)}</div>
    <section class="room-create first-visit">
      <div class="room-nav"><label class="room-picker">
        <select aria-label="选择场所" data-game-field="newRoomType">${renderOptions(types,types[0])}</select>${ink("down")}</label>
        <button type="button" class="bare swap-preview" data-game-action="previewPicker">换一处</button></div>
      <div class="encounter">${campusFace(guide.role,guide.art)}<div>
        <strong>${escapeHtml(guide.name)}</strong><small>${escapeHtml(contact)}</small>
        <p>${escapeHtml(previewWords(types[0],guide))}</p></div></div>
      ${action("addRoom","记下这里","book","main wide")}
      ${journeyShortcut()}
      ${moreOptions("自定名称与建筑用途",memoryInput("newRoomName","场所名称 · 可选","","text",rule.hint)+buildingPurposeField(building))}
    </section></section>`;
}

function renderInteriorVenuePanelHtml(building, room, item, person) {
  if (!building) return "";
  const title = getBuildingDisplayName(getStructureRegionById(building.id),building);
  const rule = getBuildingRule(building);
  const types = rule.roomTypes;
  if(!building.rooms.length && campusBlueprint())return firstRoomPreview(building,title,types,rule);
  const tab = memoryUI.roomTab;
  const add = memoryUI.addRoom || !building.rooms.length;
  const picker = building.rooms.length>1 || !room ? `<label class="room-picker named-room">
      <span class="active-name" aria-hidden="true">${escapeHtml(getRoomDisplayName(room))}</span>
      <select aria-label="切换场所" data-game-field="jumpRoom">${building.rooms.map(r =>
        `<option value="${escapeAttr(r.id)}"${r===room?" selected":""}>${escapeHtml(getRoomDisplayName(r))}</option>`).join("")}
      </select>${ink("down")}</label>` : `<h2 class="mem-title">${escapeHtml(getRoomDisplayName(room))}</h2>`;
  return `<section class="memory-page inside">
    <div class="section-kicker">${ink("building")}${escapeHtml(venueKicker(building,title,getRoomDisplayName(room)))}</div>
    ${building.rooms.length?`<div class="room-nav">${picker}
      ${action("toggleRoom",add?"收起":"加场所",add?"minus":"plus","text",`aria-expanded="${add}"`)}</div>`:""}
    ${add?`<section class="room-create">
      ${!building.rooms.length ? `<h3>先去哪儿看看？</h3>` : ""}
      <div class="mem-fields">${memorySelect("newRoomType","场所类型",types,types[0])}${memoryInput("newRoomName","名字 · 可选","","text",rule.hint)}</div>
      ${action("addRoom",building.rooms.length?"添加场所":"去"+types[0]+"看看",building.rooms.length?"plus":"next","main wide")}
      ${building.rooms.length||readJourney().step===1?"<small>选中后，这个地方会留在你的手记里。</small>":""}
      ${!building.rooms.length?journeyShortcut()+moreOptions("修改建筑用途",buildingPurposeField(building)):""}</section>`:""}
    ${room&&!add?`<div class="venue-tabs">${[["room","场所","door"],["people",room.people.length?"人物 "+room.people.length:"人物","people"],["items",room.items.length?"物品 "+room.items.length:"物品","box"]]
      .map(([key,label,icon])=>action("roomTab",label,icon,tab===key?"picked":"",`data-tab="${key}" aria-pressed="${tab===key}"`)).join("")}</div>
      ${tab==="people"?renderPersonPage(room,person):tab==="items"?renderItemPage(room,item):`
        ${roomEncounter(building,room)}
        ${placePhotos(room,"Room",getRoomDisplayName(room))}
        ${moreOptions("场所设置",`<div class="mem-fields">${memoryInput("roomName","场所名称",room.name)}
          ${roomTypeField(room,types)}</div>
          ${buildingPurposeField(building)}
          ${action("deleteRoom","删除整个场所","trash","danger text")}`, "room-options")}`}`:""}</section>`;
}

function setRoomTab(tab) {
  memoryUI.roomTab = tab;
  memoryUI.addRecord = false;
  memoryUI.revealTab = true;
  const room = getSelectedRoom();
  if (tab==="people" && !getSelectedPerson()) state.gameData.selectedPersonId=room?.people[0]?.id || "";
  if (tab==="items" && !getSelectedItem()) state.gameData.selectedItemId=room?.items[0]?.id || "";
  renderGamePanel({force:true});
}

function resetPhotoEdit() {
  memoryUI.edit="";
  memoryUI.chosen="";
  state.selectedInteriorSpotPhotoForEditId="";
  state.selectedBuildingPhotoForEditId="";
  state.selectedSpotPhotoForEditId="";
}

function refreshMemoryPanel(target, spot, region, building, room, item, person) {
  const indoor = state.gameData.location.kind==="building";
  const key = [state.selectedSchoolId,indoor,room?.id,indoor ? state.selectedInteriorInteractionKey : target?.key].join("|");
  const same = memoryUI.panel === key;
  const scroll = same && !memoryUI.revealTab ? els.gamePanel.scrollTop : 0;
  if (!same) {
    memoryUI.roomTab = "room";
    memoryUI.addRoom = false;
    memoryUI.addRecord = false;
    resetPhotoEdit();
    memoryUI.panel = key;
  }
  const openActions = same && !memoryUI.revealTab && els.gamePanel.querySelector(".more-options[open] summary")?.textContent;
  memoryUI.revealTab = false;
  memoryUI.album = null;
  els.gamePanel.innerHTML = indoor ? renderInteriorInteractionPanelHtml(building,room,item,person)
    : target ? renderNearbyInteractionPanelHtml(target,spot,region,building) : renderEmptyGamePanelHtml();
  if(indoor)updateFloorView();
  const options = els.gamePanel.querySelector(".more-options");
  if (openActions && options?.querySelector("summary").textContent===openActions) options.open = true;
  els.gamePanel.scrollTop = scroll;
  for (const chip of els.gamePanel.querySelectorAll(".mem-chips .picked")) {
    chip.parentElement.scrollLeft = chip.offsetLeft - (chip.parentElement.clientWidth - chip.offsetWidth) / 2;
  }
  const chat = els.gamePanel.querySelector(".conversation");
  if (chat) chat.scrollTop = chat.scrollHeight;
  if (memoryUI.edit) els.gamePanel.querySelector(".photo-tile.selected")?.scrollIntoView({block:"nearest"});
}

function rememberInteriorEntity() {
  const room = getSelectedRoom();
  const spot = getSelectedInteriorSpot(room);
  if (!room || !spot) return;
  const isPerson = spot.kind==="人物";
  const name = getInteriorSpotDisplayName(spot,room.spots.indexOf(spot));
  const records = isPerson ? room.people : room.items;
  let entity = records.find(r => r.name===name);
  if (!entity) {
    entity = isPerson ? normalizePerson({name,type:"同学",look:freeStyle(),photo:spot.photos[0] || null})
      : normalizeMemoryItem({name,type:"物品",photos:spot.photos});
    records.push(entity);
  }
  selectInteriorInteraction("venue:"+room.id);
  if (isPerson) state.gameData.selectedPersonId=entity.id;
  else state.gameData.selectedItemId=entity.id;
  setRoomTab(isPerson?"people":"items");
  markGameDirty();
  queueDraw();
}
// Limit the number of extra images decoded when viewing a large collection.
function refreshViewerStrip(v) {
  const strip = byId("viewerStrip");
  const first = clamp(v.index-3,0,Math.max(0,v.photos.length-7));
  const last = Math.min(first+7,v.photos.length);
  strip.hidden = last < 2;
  if (strip.hidden) { strip.replaceChildren(); return; }
  const keyboard = strip.contains(document.activeElement);
  if (strip.firstElementChild?.dataset.index!==String(first)) {
    const buttons = v.photos.slice(first,last).map((photo,i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.index = first+i;
      button.setAttribute("aria-label","查看第 "+(first+i+1)+" 张");
      const img = document.createElement("img");
      img.alt = "";
      img.src = getPhotoUrl(photo);
      button.append(img);
      return button;
    });
    strip.replaceChildren(...buttons);
  }
  for (const button of strip.children) {
    const current = Number(button.dataset.index)===v.index;
    button.setAttribute("aria-current",String(current));
    button.tabIndex = current ? 0 : -1;
    if (current && keyboard) button.focus({preventScroll:true});
  }
}

function viewerStep(delta) {
  const v = memoryUI.viewer;
  v.index = wrapIndex(v.index + delta, v.photos.length);
  const photo = v.photos[v.index];
  byId("viewerImage").src = getPhotoUrl(photo);
  byId("viewerDate").textContent = getPhotoDateLabel(photo)+(photo.original?" · 预览图":"");
  byId("viewerIndex").textContent = (v.index + 1)+" / "+v.photos.length;
  refreshViewerStrip(v);
  v.x = v.y = 0;
  zoomPhoto(1);
}
function openViewer(photos,title,index = 0,walk = null) {
  if (!photos?.length) return;
  stopWalking();
  memoryUI.viewer = {photos,title,index,walk,scale:1};
  byId("viewerTitle").textContent = title;
  byId("viewerWalk").hidden = !walk;
  byId("viewerStrip").replaceChildren();
  byId("viewerNext").hidden = byId("viewerPrev").hidden = photos.length<2;
  viewerStep(0);
  byId("viewer").showModal();
}
function zoomPhoto(scale) {
  const v = memoryUI.viewer;
  const image = byId("viewerImage");
  v.scale = clamp(scale,1,5);
  const zoom = byId("viewerZoom");
  const zoomed = v.scale>1;
  if (zoom.getAttribute("aria-pressed")!==String(zoomed)) {
    zoom.setAttribute("aria-pressed",String(zoomed));
    zoom.setAttribute("aria-label",zoomed ? "还原照片" : "放大照片");
    zoom.innerHTML = ink(zoomed ? "zoomOut" : "zoom");
    image.classList.toggle("zoomed",zoomed);
  }
  const maxX = (v.scale-1)*image.clientWidth/2;
  const maxY = (v.scale-1)*image.clientHeight/2;
  v.x = clamp(v.x,-maxX,maxX);
  v.y = clamp(v.y,-maxY,maxY);
  image.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.scale})`;
}
function bindViewer() {
  const dialog = byId("viewer");
  const stage = dialog.querySelector(".viewer-stage");
  const touches = new Map();
  let start, span;
  byId("viewerStrip").onclick = event => {
    const button = event.target.closest("button[data-index]");
    if (button) viewerStep(Number(button.dataset.index)-memoryUI.viewer.index);
  };
  byId("viewerNext").onclick = () => viewerStep(1);
  byId("viewerPrev").onclick = () => viewerStep(-1);
  byId("viewerZoom").onclick = () => zoomPhoto(memoryUI.viewer.scale===1 ? 2 : 1);
  byId("viewerClose").onclick = () => dialog.close();
  byId("viewerWalk").onclick = () => {
    const walk = memoryUI.viewer.walk;
    dialog.close();
    if (walk && document.body.dataset.sheet==="mini") setSheet("half");
    if (walk) walk();
  };
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    touches.clear();
    start = span = null;
    byId("viewerImage").removeAttribute("src");
    byId("viewerStrip").replaceChildren();
    memoryUI.viewer = null;
  });
  dialog.onkeydown = event => {
    if (event.key==="ArrowRight" || event.key==="ArrowLeft") {
      event.preventDefault();
      viewerStep(event.key==="ArrowRight"?1:-1);
    }
  };
  stage.ondblclick = byId("viewerZoom").onclick;
  stage.onwheel = event => {
    event.preventDefault();
    zoomPhoto(memoryUI.viewer.scale * (event.deltaY>0 ? .8 : 1.25));
  };
  const finger = e => ({x:e.clientX,y:e.clientY});
  stage.onpointerdown = e => {
    if (!dialog.open || e.button!==0) return;
    stage.setPointerCapture(e.pointerId);
    const v = memoryUI.viewer;
    touches.set(e.pointerId,finger(e));
    if (touches.size===1) start = {...finger(e),left:v.x,top:v.y};
    else if (touches.size===2) { span = distance(...touches.values())/v.scale; start=null; }
  };
  stage.onpointermove = e => {
    if (!touches.has(e.pointerId)) return;
    const v = memoryUI.viewer;
    touches.set(e.pointerId,finger(e));
    if (touches.size===2 && span) zoomPhoto(distance(...touches.values())/span);
    else if (start && v.scale>1) {
      v.x=start.left+e.clientX-start.x;
      v.y=start.top+e.clientY-start.y;
      zoomPhoto(v.scale);
    }
  };
  stage.onpointercancel = stage.onpointerup = e => {
    if (!touches.delete(e.pointerId) || !dialog.open) return;
    if (touches.size===1) {
      const finger = touches.values().next().value;
      start = {...finger,left:memoryUI.viewer.x,top:memoryUI.viewer.y,pinch:true};
      span = 0;
      return;
    }
    if (start?.pinch || !start || e.type==="pointercancel" || memoryUI.viewer.scale>1) return;
    const dx=e.clientX-start.x;
    if (Math.abs(dx)>40 && Math.abs(dx)>Math.abs(e.clientY-start.y)) viewerStep(dx<0?1:-1);
    start=null;
  };
}

function handleMemoryAction(name,button) {
  const album = memoryUI.album;
  const reading = name==="roomTab" && button.dataset.tab!=="room" || name==="recordEntity" ||
    name==="organize" && album && memoryUI.edit!==album.key || name==="toggleRoom" && !memoryUI.addRoom;
  if (reading && byId("sheetTabs").offsetHeight && document.body.dataset.sheet!=="full") setSheet("full");
  switch (name) {
    case "visitBuilding": visitBuilding(button.dataset.id); break;
    case "crossCampus": walkToCampusGate(button.dataset.id); break;
    case "previewPicker": {
      const field=els.gamePanel.querySelector('[data-game-field="newRoomType"]');
      if(!field)break;
      field.focus();
      try { if(field.showPicker)field.showPicker();else field.click(); }catch{}
      break;
    }
    case "meet": meetSomeone(); break;
    case "friendNotes": openFriendNotes(getSelectedPerson()); break;
    case "dressPerson": openCharacter(getSelectedPerson()); break;
    case "talk": openPersonChat(getSelectedPerson()); break;
    case "nextGoal": advanceJourney(); break;
    case "showJourney": showJourney(); break;
    case "fieldNotes": showJourney("frames"); break;
    case "addViaArt":
      if (album) handleGameAction("upload"+album.kind+"Photo",button);
      break;
    case "guide":
      setGameInfoTab("help");
      toggleGameInfoPanel(true);
      break;
    case "openTile": {
      if (!album) break;
      const index = album.photos.findIndex(p=>p.id===button.dataset.photoId);
      if (index<0) break;
      if (memoryUI.edit === album.key) {
        memoryUI.chosen=button.dataset.photoId;
        handleGameAction("select"+album.kind+"Photo",button);
      } else openViewer(album.photos,album.title,index);
      break;
    }
    case "organize":
      if (!album) break;
      if (memoryUI.edit===album.key) resetPhotoEdit();
      else {
        resetPhotoEdit();
        memoryUI.edit=album.key;
      }
      renderGamePanel({force:true});
      break;
    case "roomTab":
      resetPhotoEdit();
      setRoomTab(button.dataset.tab);
      break;
    case "addGear": {
      const room=getSelectedRoom(),type=button.dataset.gear;
      if(!room || !Object.hasOwn(ROOM_GEAR,type))break;
      const name=els.gamePanel.querySelector('[data-game-field="newItemName"]')?.value.trim() || type;
      const item=normalizeMemoryItem({type,name,description:ROOM_GEAR[type].description});
      room.items.push(item);room.updatedAt=item.createdAt;
      state.gameData.selectedItemId=item.id;
      resetPhotoEdit();memoryUI.addRecord=false;
      markGameDirty();renderGamePanel({force:true});queueDraw();
      break;
    }
    case "selectItem":
    case "addPerson":
    case "addItem":
      resetPhotoEdit();
      memoryUI.addRecord=false;
      handleGameAction(name,button);
      break;
    case "toggleRecord":
      memoryUI.addRecord=!memoryUI.addRecord;
      renderGamePanel({force:true});
      els.gamePanel.querySelector(".add-record input")?.focus();
      break;
    case "toggleRoom":
      memoryUI.addRoom=!memoryUI.addRoom;
      renderGamePanel({force:true});
      break;
    case "viewPerson": {
      const person = getSelectedPerson();
      if (person?.photo) openViewer([person.photo],person.name);
      break;
    }
    case "sayHello":
      handleGameAction(name,button);
      els.gamePanel.querySelector('[data-game-action="sayHello"]')?.scrollIntoView({block:"nearest"});
      break;
    case "recordEntity": rememberInteriorEntity(); break;
    case "newSpot": els.mapPhotoButton.click(); break;
    case "bindHere":
      selectNearbyInteraction("structure:"+button.dataset.id);
      linkNearbyPhotoSpotAsEntrance();
      break;
    case "goEntrance": {
      const spot = state.gameData.photoSpots.find(s=>s.id===button.dataset.id);
      if (spot && isPlayerCircleTouchingPhotoSpot(spot)) selectNearbyInteraction("photoSpot:"+spot.id);
      else if (spot) setMoveTargetFromClick(spot);
      break;
    }
    case "recent": showSpot(memoryUI.recent[Number(button.dataset.index)]); break;
    case "deleteRoom": deleteSelectedRoom(); break;
    case "deleteRoomPhoto": deleteSelectedRoomPhoto(); break;
    default: handleGameAction(name,button);
  }
}

function askMemoryChange(question, label, icon="trash") {
  const dialog = byId("confirmMemory");
  if (dialog.open) return Promise.resolve(false);
  byId("memoryPrompt").textContent = question;
  byId("memoryRisk").textContent = "会在本机保留一次恢复点，可在「设置 · 存档」找回。";
  byId("memoryProceed").textContent = label;
  dialog.querySelector(".prompt-symbol").innerHTML = ink(icon);
  dialog.returnValue = "cancel";
  return new Promise(resolve => {
    dialog.addEventListener("close",()=>resolve(dialog.returnValue==="proceed"),{once:true});
    dialog.showModal();
  });
}

async function confirmMemoryAction(actionName,button) {
  const room = getSelectedRoom();
  const album = memoryUI.album;
  let reason;
  if (actionName==="deleteRoom") {
    reason = "删除场所「"+room.name+"」及其中的 "+room.spots.length+" 个拍照点、"+room.people.length+" 个人物、"+room.items.length+" 件物品和相关照片";
  } else if (actionName==="deletePerson") reason = "移除「"+getSelectedPerson().name+"」和聊天记录";
  else if (actionName==="deleteItem") reason = "删除「"+getSelectedItem().name+"」和关联照片";
  else if (actionName==="unlinkPhotoSpotEntrance") reason = "解除入口关联，保留楼内回忆";
  else if (album?.photos.length) {
    const photo = album.photos[album.index];
    if (!photo || memoryUI.edit!==album.key) return;
    reason = "删除「"+album.title+"」的第 "+(album.index+1)+" 张照片（"+photo.name+"）";
    if (album.kind==="Spot" && album.photos.length===1) reason+="，保留打卡点和已有入口";
  } else reason = "删除这个打卡点"+(actionName==="deletePhotoSpotSelected" && getPhotoSpotEntrance(getActivePhotoSpot())?"和它关联的入口，楼内记录会保留":"");
  const unlink = actionName==="unlinkPhotoSpotEntrance";
  state.confirming = true;
  try {
    const confirmed = await askMemoryChange(reason+"？",unlink ? "解除关联" : actionName==="deletePerson" ? "确认移除" : "确认删除",unlink ? "door" : "trash");
    if (!confirmed || !button.isConnected) return;
    if (!await protectProgress(state.selectedSchoolId,"删除或解绑") || !button.isConnected) return;
    handleMemoryAction(actionName,button);
    if (!album?.photos.length) resetPhotoEdit();
    updateNearbyGameContext();
    renderGamePanel({force:true});
    queueDraw();
    if (await flushProgress()) setGameNotice("已更新，可在设置中找回上一步");
  } finally { state.confirming = false; }
}

async function importPhotos(files, handler) {
  if (localSave.importing || !files.length) return;
  stopWalking();
  const before = getExplorationProgress().litCells;
  const count = countPhotos(state.gameData);
  const shell = document.querySelector(".app-shell");
  try {
    if (!await flushProgress()) return;
    const replace = (handler===setSelectedPersonPhoto && getSelectedPerson()?.photo) ||
      ([setPlayerPortraitFromDorm,saveHeroPicture].includes(handler) && state.gameData.player.portrait);
    if (replace && (!await askMemoryChange("更换这张照片？","确认更换","photo") ||
      !await protectProgress(state.selectedSchoolId,"换照片"))) return;
    localSave.importing = true;
    shell.inert = true;
    showLocalSaveState();
    resetPhotoEdit();
    const single = [setSelectedPersonPhoto,setPlayerPortraitFromDorm,saveHeroPicture].includes(handler);
    await handler(single ? files[0] : files);
    if (!await localSave.pending) return;
    const lit = getExplorationProgress().litCells;
    const added = countPhotos(state.gameData) - count;
    const main = added>0 ? "已保存 "+added+" 张照片" : "照片已更新";
    const label = before===0 && lit>0 ? "点亮了第一个地方！" : lit>before ? "点亮了 "+(lit-before)+" 个区域" : main;
    setGameNotice(label + (state.album.handle && !state.album.enabled ? " · 仅存本机" : ""));
    if (lit>before && !matchMedia("(prefers-reduced-motion: reduce)").matches) els.explorationProgress.animate?.([{transform:"scale(1)"},{transform:"scale(1.04)"},{transform:"scale(1)"}],500);
    renderGamePanel({force:true});
    queueDraw();
  } catch (error) {
    setGameNotice("未能完整导入照片，请检查文件和存储空间");
    console.warn(error);
  } finally {
    shell.inert = false;
    localSave.importing=false;
    showLocalSaveState();
    if (localSave.error) setGameNotice("照片尚未写入本机，请重试保存");
  }
}
