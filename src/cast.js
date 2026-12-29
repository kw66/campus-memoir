// Portraits from the author's 研究生模拟器 V2 roster, with matching campus walk frames.
// A costume never changes who the player is, or any game rule.
const playerStyles=[
  ["normal","大多数"],["genius","院士转世"],["social","社交达人"],["rich","富可敌国"],
  ["teacher-child","导师子女"],["chosen","天选之人"],["rewinder","轮回者"],["research-captain","统御者"],
  ["normal-reversed","怠惰"],["genius-reversed","愚钝"],["social-reversed","嫉妒"],
  ["rich-reversed","贪求"],["teacher-child-reversed","玩世"],["chosen-reversed","空想"]
].map(([id,name],index)=>({id,name,index,url:"./assets/grad-"+id+".webp"}));
const spriteBook=new Map();
const walking={x:0,y:1,travel:0};
let dressing=null;
const firstOutfit={look:0,usePortrait:false};
function actorArt(url) {
  if(!spriteBook.has(url)){
    const img=new Image();
    spriteBook.set(url,img);
    img.onload=()=>{
      queueDraw();
      if(dressing && byId("characterDialog")?.open)paintLooks();
    };
    img.src=url;
  }
  const img=spriteBook.get(url);
  return img.naturalWidth?img:null;
}
function styleIndex(v){
  return Number.isInteger(v)&&v>=0&&v<playerStyles.length?v:0;
}
function campusPeople(){
  return Object.values(state.gameData.buildings).flatMap(b=>b.rooms.flatMap(r=>r.people));
}
function usedStyleBy(index,who) {
  if(who===firstOutfit)return "";
  const player=state.gameData.player;
  if(player!==who && player.look===index)return "你";
  const other=campusPeople().find(p=>p!==who && !p.campusRole && p.look===index);
  return other && getPersonDisplayName(other);
}
function freeStyle(){
  const unused=playerStyles.find(a=>!usedStyleBy(a.index,null));
  return unused?.index ?? (campusPeople().length+1)%playerStyles.length;
}
const localCostumes={library:3,swim:12,gym:4,canteen:5,lab:6,office:7,museum:13,arts:8,hall:14,dormitory:9,
  garden:10,music:11,other:0,market:17,teaching:1,computing:2,
  basketball:18,badminton:19,tennis:20,clinic:21,archive:22,observatory:23};
function campusFigure(role,building=null){
  if(role==="library"){
    const key=(districtForSite(building?.id)||currentDistrict())?.key;
    if(key==="gaoxin")return 15;
    if(key==="west" || key==="jimei")return 16;
  }
  return localCostumes[role] ?? 0;
}
function drawLocalFigure(ctx,id,x,y,size,flip=false) {
  if(id>=18)return figureFrame(ctx,actorArt("./assets/neighbors.webp"),3,2,id%3,Math.floor((id-18)/3),x,y,size,flip);
  const more=id>=12;
  figureFrame(ctx,actorArt(more?"./assets/campus-crew.webp":"./assets/cast.webp"),3,more?2:4,id%3,Math.floor((id%12)/3),x,y,size,flip);
}
function personVignette(person,building=null) {
  if(!person.campusRole || person.photo)return portraitElement(person);
  const owner=building||Object.values(state.gameData.buildings).find(b=>b.rooms.some(r=>r.people.includes(person)));
  return campusFace(person.campusRole,campusFigure(person.campusRole,owner));
}
function portraitElement(person) {
  if(person.photo && (person.usePortrait!==false || person.campusRole))return '<img alt="" src="'+escapeAttr(getPhotoUrl(person.photo))+'">';
  if(person.campusRole)return campusFace(person.campusRole);
  return '<img class="grad-face" src="'+playerStyles[styleIndex(person.look)].url+'" alt="">';
}
function figureFrame(g,img,cols,rows,col,row,x,y,height,flip=false) {
  if(!img)return;
  const w=img.naturalWidth/cols,h=img.naturalHeight/rows;
  g.save();g.translate(x,y);
  if(flip)g.scale(-1,1);
  const width=height*w/h;
  g.drawImage(img,col*w+.5,row*h+.5,w-1,h-1,-width/2,-height,width,height);
  g.restore();
}
function stepFigure(point,next) {
  const dx=next.x-point.x,dy=next.y-point.y,len=Math.hypot(dx,dy);
  if(!len)return;
  // A diagonal key chord has one facing, even when the free axis changes
  // from cell to cell along a wall. Only real displacement advances the gait.
  const intent=state.movementKeys.size && getMovementVector();
  walking.x=intent?intent.x:dx/len;
  walking.y=intent?intent.y:dy/len;
  walking.travel+=len/(isInsideBuildingView()?23:36);
}
function footShadow(g,x,y,w,hero=false) {
  g.fillStyle="#22372944";g.beginPath();g.ellipse(x,y,w,w*.3,0,0,Math.PI*2);g.fill();
  if(hero){
    g.lineWidth=2;g.strokeStyle="#fff9d9";
    g.beginPath();g.ellipse(x,y-1,w*.88,w*.24,0,0,Math.PI*2);g.stroke();
  }
}
function drawHead(g,subject,x,y,r){
  const photo=subject.portrait || subject.photo;
  const custom=subject.usePortrait!==false && photo && getCachedPhotoImage(photo);
  const img=custom && isPhotoImageReady(custom)?custom:actorArt(playerStyles[styleIndex(subject.look)].url);
  g.save();
  g.fillStyle="#fff4cf";g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  g.clip();
  if(img)drawCoverImage(g,img,x-r,y-r,r*2,r*2);
  g.restore();
  g.strokeStyle="#fff9ec";g.lineWidth=Math.max(1,r*.11);
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();
}
function walkFrame(g,{x,y,height,subject,motion,hero=false}) {
  const standing=!motion || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const {x:dx,y:dy,travel}=motion||walking;
  const side=Math.abs(dx)>.57,back=!side&&dy<0;
  const phase=Math.floor(travel)%4;
  const lift=standing?0:height*.029*Math.abs(Math.sin(travel*Math.PI*.5));
  const photo=subject.usePortrait!==false && (subject.portrait||subject.photo);
  const custom=photo && getCachedPhotoImage(photo);
  footShadow(g,x,y,height*.218,hero);
  if(subject.fullBody && custom && isPhotoImageReady(custom)){
    drawContainImage(g,custom,x-height*.45,y-height-lift,height*.9,height);
    return;
  }
  const frame=standing?0:side?2+phase%2:back?4:phase%2;
  const flip=standing?false:side?dx<0:phase>=2;
  const img=actorArt("./assets/grad-walk.webp");
  if(img)figureFrame(g,img,5,14,frame,styleIndex(subject.look),x,y-lift,height,flip);
  if(!img || custom && isPhotoImageReady(custom))drawHead(g,subject,x,y-lift-height*.708,height*.258);
}

function drawVehicle(g,player,x,y,s,moving) {
  const art=actorArt("./assets/transport.webp");
  const bike=player.transport==="bike";
  const {x:dx,y:dy}=walking;
  const frame=!moving?0:dy<-.3?2:Math.abs(dx)<.26?3:dy>.35?0:1;
  const h=(frame===1?54:49)*s;
  footShadow(g,x,y,27*s,true);
  figureFrame(g,art,4,2,frame,bike?0:1,x,y,h,dx<0);
  const cx=x+(frame===3?0:(dx<0?1:-1)*10*s),cy=y-h-10*s;
  g.save();
  g.shadowColor="#182f394d";g.shadowBlur=3;g.shadowOffsetY=2;
  drawHead(g,player,cx,cy,13.1*s);
  g.restore();
}
function indoorFigureScale() {
  const rect=getInteriorCanvasRect();
  return clamp(Math.min(rect.width,rect.height)/355,.88,2.45);
}
function riding() {
  return state.gameData.location.kind==="campus" && state.gameData.player.riding===true;
}
function drawStudent(ctx,point,scale) {
  const moving=state.moveTarget || state.movementKeys.size;
  const subject=state.gameData.player;
  const size=studentScale(scale);
  const height=size*(riding()?79:68);
  if(riding())drawVehicle(ctx,subject,point.x,point.y,size,moving);
  else walkFrame(ctx,{...point,height,hero:true,subject,motion:moving?walking:null});
  if(!moving && showMapAnnotations()){
    const w=size*(riding()?62:40);
    actorHit={x:point.x-w/2,y:point.y-height,w,h:height,title:"我的形象",open:()=>openCharacter()};
  }
}

function drawRoomGuide(ctx,room,x,y,w,h) {
  const building=peekSelectedBuildingMemory();
  const guide=roomGuide(building);
  if (!showMapAnnotations() || w<175 || h<155) return;
  if(room)drawAuthoredFriend(ctx,room,x,y,w,h);
  if(guide.remote || guide.room && guide.room!==room)return;
  const s=clamp(Math.min(w,h)/338,.79,2.27);
  const bed=roomTheme(room)==="bedroom";
  // Keep the resident in place as the player passes. Only the bubble
  // needs to move out of the way of a face or another label.
  const a=x+w*(bed?.68:.69);
  const b=y+h*(bed?.595:.64);
  const size=68*s;
  const name=guide.name;
  ctx.save();
  ctx.font='bold '+clamp(Math.round(12*s),12,18)+'px "Microsoft YaHei",sans-serif';
  const label=Array.from(name).slice(0,6).join("");
  const width=Math.max(52,Math.ceil(ctx.measureText(label).width+36));
  const top=b-size-31;
  const options=[a-width/2,a-12,a+11-width];
  let textX;
  for(const left of options){
    const q=clamp(left,x+4,x+w-width-4);
    if(top>=y && claimMarker(q,top,width,24)){textX=q;break;}
  }
  const bodyWidth=Math.max(38,size*.52);
  const body={x:a-bodyWidth/2,y:b-size,w:bodyWidth,h:size+4};
  markerBounds.push(body);
  const person=guide.person;
  footShadow(ctx,a,b,size*.22);
  drawLocalFigure(ctx,guide.art,a,b,size,true);
  if(person?.photo)drawHead(ctx,person,a,b-size*.8,size*.216);
  const open=()=>{
    if(building!==peekSelectedBuildingMemory())return;
    if(!room && !building.rooms.length)addRoomToSelectedBuilding();
    if (room && getSelectedRoom()?.id!==room.id) selectRoom(room.id);
    meetSomeone();
  };
  picks.push({...body,title:"和"+name+"聊天",open});
  if(textX===undefined){ctx.restore();return;}
  ctx.fillStyle="#fff9e6";ctx.beginPath();ctx.moveTo(a-5,top+22);ctx.lineTo(a,top+28);ctx.lineTo(a+5,top+22);ctx.fill();
  rounded(ctx,textX,top,width,23,11,"#fff9e6");
  ctx.fillStyle="#1c594e";ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillText(label,textX+9,top+12);
  const cx=textX+width-21;
  rounded(ctx,cx,top+6,14,10,3,"#b6542a");
  ctx.fillStyle="#b6542a";ctx.beginPath();ctx.moveTo(cx+3,top+14);ctx.lineTo(cx+3,top+19);ctx.lineTo(cx+8,top+14);ctx.fill();
  ctx.fillStyle="#fff8dc";
  for(let i=0;i<3;i++)ctx.fillRect(cx+2.5+3.6*i,top+10,1.8,1.8);
  ctx.restore();
  picks.push({x:textX,y:top,w:width,h:26,title:"和"+name+"聊天",open});
}

function syncRideButton() {
  const button=byId("rideButton");
  const ride=riding();
  button.hidden=isInsideBuildingView();
  button.setAttribute("aria-pressed",String(ride));
  button.title=ride?"下车步行":"选择自行车或电动车";
  button.setAttribute("aria-label",button.title);
  button.querySelector("span").textContent=ride?"下车":"骑车";
}
function changeTransport(){
  if(!state.mapImage || state.editorEnabled || inputBlocked() || isInsideBuildingView())return;
  if(riding())return boardVehicle(null);
  keepRouteWhileLooking();
  byId("rideDialog").showModal();
}
function boardVehicle(name) {
  const player=state.gameData.player;
  const bike=name==="bike";
  if(name)player.transport=bike?"bike":"scooter";
  player.riding=!!name;
  syncRideButton();
  if(guidedPath)renderGamePanel({force:true});
  markGameDirty({keepExplorationCache:true});
  setGameNotice(!name?"下车走走吧":(bike?"骑上自行车":"骑上小电驴")+" · 进楼自动停车");
  queueDraw();
}

function dressSubject() {
  return dressing?.person || state.gameData.player;
}
function dressPhoto(subject) {
  return dressing?.person?subject.photo:subject.portrait;
}
function paintLooks() {
  if(!dressing)return;
  const subject=dressSubject();
  const photo=dressPhoto(subject);
  const showing=!!photo&&subject.usePortrait!==false;
  const index=styleIndex(subject.look);
  const canvas=byId("lookPreview"),g=canvas.getContext("2d");
  g.clearRect(0,0,canvas.width,canvas.height);
  walkFrame(g,{x:canvas.width/2,y:canvas.height-19,height:canvas.height-24,subject:{...subject,portrait:photo}});
  const img=photo && getCachedPhotoImage(photo);
  if(img && !img.complete && dressing.pending!==img) {
    dressing.pending=img;
    img.addEventListener("load",()=>{if(byId("characterDialog").open)paintLooks();},{once:true});
  }
  const owner=usedStyleBy(index,subject);
  byId("outfitName").textContent=showing?(subject.fullBody?"自选立绘":"自选头像"):playerStyles[index].name;
  byId("outfitTip").textContent=owner&&!showing?owner+"也在用这款，可以穿同款。":"只换外观，身份由你决定。";
  for(const option of byId("lookOptions").querySelectorAll("[data-look]")){
    option.setAttribute("aria-pressed",String(!showing && Number(option.dataset.look)===index));
  }
  byId("wearPhoto").hidden=!photo;
  byId("wearPhoto").textContent=showing?"换回 Q 版":"使用照片";
  byId("portraitLabel").textContent=photo?"更换图片":"导入自己的图片";
  byId("customMode").hidden=!showing;
  byId("wholeFigure").checked=!!subject.fullBody;
}
function updateFirstOutfit(){
  const start=byId("firstLook");
  const remaining=STORY_CAMPUSES.filter(c=>!state.schools.some(s=>s.officialId===c.id));
  start.hidden=!remaining.length;
  // Offer the same bundled look when starting the other school. Never copy
  // player-provided photos or any of the first school's progress across.
  if(!firstOutfit.chosen && getSelectedSchool() && state.mapImage && !state.loadingSchool)
    firstOutfit.look=styleIndex(state.gameData.player.look);
  const style=playerStyles[firstOutfit.look];
  const another=remaining.length===1;
  const label=another?(remaining[0]===USTC_WORLD?"中科大":"厦门理工")+"初始形象":"初次进校的形象";
  if(another)byId("storyNote").before(start);
  else byId("welcomeTitle").after(start);
  start.classList.toggle("another",another);
  start.innerHTML=`<img src="${style.url}" alt=""><span><small>${label}</small><b>${style.name}</b></span><strong>换一身</strong>${ink("next")}`;
}
function openCharacter(person=null){
  const first=person===firstOutfit;
  if(!first && (!getSelectedSchool()||!state.mapImage||state.editorEnabled||localSave.importing||person?.campusRole))return;
  byId("setPortrait").hidden=first;
  byId("lookHelp").textContent=first?"进校后可以点自己换装，也可以导入头像或透明立绘。":"点一款直接试穿。小圆点表示有人在用。图片随本校存档保留，换装不会删除它。";
  stopWalking();
  dressing={person,game:state.gameData};
  byId("characterTitle").textContent=person&&!first?getPersonDisplayName(person)+"的形象":"我的形象";
  byId("lookOptions").innerHTML=playerStyles.map(a=>{
    const owner=usedStyleBy(a.index,dressSubject());
    return `<button type="button" data-look="${a.index}" title="${a.name}${owner?" · "+escapeAttr(owner)+"在用":""}">
       <img src="${a.url}" alt="">${a.name}${owner?'<i aria-label="同校有人在用"></i>':""}</button>`;
  }).join("");
  byId("characterDialog").showModal();
  byId("characterDialog").querySelector(".config-body").scrollTop=0;
  paintLooks();
}
async function saveHeroPicture(file) {
  const game=state.gameData;
  const photo=await createPhotoFromFile(file,{kind:"portrait"});
  if(game!==state.gameData)return;
  game.player.portrait=photo;
  game.player.usePortrait=true;
  game.player.fullBody=false;
  markGameDirty();
}
function bindCharacter(){
  document.body.insertAdjacentHTML("beforeend",`
    <dialog class="field-dialog" id="characterDialog" aria-labelledby="characterTitle">
      <div class="field-head"><div><small>研究生模拟器 V2 · 联动衣橱</small><h2 id="characterTitle">我的形象</h2></div>
        <button id="lookClose" type="button" class="bare modal-x" aria-label="关闭形象设置">${ink("close")}</button></div>
      <div class="config-body">
        <div class="outfit-preview">
          <canvas id="lookPreview" width="260" height="320" aria-hidden="true"></canvas>
          <div><strong id="outfitName"></strong><p id="outfitTip"></p>
            <button type="button" class="bare" hidden id="wearPhoto"></button></div>
        </div>
        <div id="lookOptions"></div>
        <div class="mem-actions">
          <button type="button" id="setPortrait" class="mem-button">${ink("photo")}<span id="portraitLabel"></span></button>
          <button type="button" id="lookDone" class="mem-button main">就这身</button>
        </div>
        <label id="customMode" hidden><input type="checkbox" id="wholeFigure"> 整身立绘，建议透明底 PNG 或 WebP</label>
        <p id="lookHelp"></p>
        <p id="lookResult" role="status"></p>
      </div>
      <input hidden type="file" accept="image/*" id="lookPhoto">
    </dialog>
    <dialog class="field-dialog" id="rideDialog" aria-labelledby="rideTitle">
      <div class="field-head"><div><small>沿路看看</small><h2 id="rideTitle">骑哪辆车？</h2></div>
        <button type="button" class="bare modal-x" id="rideClose" aria-label="继续步行">${ink("close")}</button></div>
      <div class="garage">
        <button type="button" data-ride="bike"><i></i><b>自行车</b><small>慢慢兜风</small></button>
        <button type="button" data-ride="scooter"><i></i><b>电动车</b><small>快些到达</small></button>
      </div>
    </dialog>`);
  byId("rideClose").onclick=()=>byId("rideDialog").close();
  byId("rideDialog").onclose=()=>{
    if(guidedPath && state.moveTarget && state.mapImage && !inputBlocked()){
      renderGamePanel({force:true});startGameLoop();
    }
  };
  byId("rideDialog").onclick=e=>{
    const option=e.target.closest("[data-ride]");
    if(!option)return;
    byId("rideDialog").close();
    boardVehicle(option.dataset.ride);
  };
  const dialog=byId("characterDialog");
  byId("openCharacter").onclick=()=>openCharacter();
  byId("firstLook").onclick=()=>openCharacter(firstOutfit);
  byId("lookClose").onclick=byId("lookDone").onclick=()=>dialog.close();
  const update=()=>{
    if(!dressing || dressing.game!==state.gameData)return;
    if(dressing.person===firstOutfit){firstOutfit.chosen=true;paintLooks();updateFirstOutfit();return;}
    if(dressing.person)dressing.person.updatedAt=new Date().toISOString();
    paintLooks();
    markGameDirty({keepExplorationCache:true});
    queueDraw();
  };
  byId("lookOptions").onclick=e=>{
    const option=e.target.closest("[data-look]");
    if(!option)return;
    dressSubject().look=styleIndex(Number(option.dataset.look));
    dressSubject().usePortrait=false;
    update();
  };
  byId("wearPhoto").onclick=()=>{dressSubject().usePortrait=dressSubject().usePortrait===false;update();};
  byId("wholeFigure").onchange=e=>{dressSubject().fullBody=e.target.checked;update();};
  const fileInput=byId("lookPhoto");
  byId("setPortrait").onclick=()=>fileInput.click();
  fileInput.onchange=async()=>{
    const file=fileInput.files[0];fileInput.value="";
    if(!file || !dialog.open || !dressing)return;
    const {person,game}=dressing;
    dialog.close();
    await importPhotos([file],person?setSelectedPersonPhoto:saveHeroPicture);
    if(state.gameData===game && (!person || person===getSelectedPerson())){
      openCharacter(person);
      byId("lookResult").textContent=state.gameNotice;
    }
  };
  dialog.onclose=()=>{
    if(!dialog.open){
      if(dressing?.person && dressing.person!==firstOutfit)renderGamePanel({force:true});
      dressing=null;
      byId("lookResult").textContent="";
    }
  };
}
