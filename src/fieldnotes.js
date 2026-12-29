// Hand-drawn close-ups for the five districts. We keep just the framing, not
// a second bitmap in the player's photo library. No camera or network access.
const encounters=[
  {zone:"gaoxin",kind:1,role:"library",name:"阿舟",title:"纸船靠岸",animal:"天鹅",place:"永怀湖",clue:"永怀湖的小桥旁",
    request:"湖上的白衣船长又出发了。瞧，它身边还有只小纸船。能把它们拍在一起吗？",
    familiar:"还记得我讲的纸船吗？今天有位白衣船长一直跟在船尾。帮我拍张合照吧！",
    detail:"试试把纸船和天鹅都留在画里。",focus:[.64,.55],detailAt:[.872,.683],
    line:"船长没上船，一路把船送到岸边。",wide:"我就知道它会领航！看，纸船比它的嘴还短一点。",close:"我把它的侧脸画在书签上了。那只小纸船，留给下一个借书的人去猜。"},
  {zone:"east",kind:2,role:"library",name:"小林",title:"橘子的学士帽",animal:"橘猫",place:"银杏树下",clue:"郭沫若广场旁的树下",
    request:"橘子趴在台阶上睡了一觉，醒来头上竟然多了顶帽子。你猜是什么做的？",
    detail:"它头顶的那一小片金色，别剪掉啦。",focus:[.51,.48],detailAt:[.476,.185],
    line:"风一吹，它就把学士帽抛了出去。",wide:"原来是银杏叶！这算不算我们学校第一只自己戴好学士帽的猫？",close:"这个眼神拍得真像。快门响过一秒，它就把帽子蹭到我鞋上了。"},
  {zone:"west",kind:0,role:"library",name:"小予",title:"叶子的圆舞曲",animal:"金鱼",place:"也西湖",clue:"也西湖的水边",
    request:"这两条鱼总在我落笔前游开。今天它们围着一片叶子打转，能帮我留一张速写的底稿吗？",
    detail:"拉远一点，看看两条鱼是怎么转身的。",focus:[.50,.48],detailAt:[.22,.33],pair:[.79,.59],
    line:"它们游了一圈，叶子刚好打了个转。",wide:"两条都在！我把这两道弧线描了下来，像一对刚写完的括号。",close:"原来尾巴是半透明的。多亏你靠得这么近，我才看清水底的光。"},
  {zone:"central",kind:3,role:"gym",name:"阿远",title:"最后一棒",animal:"小黄狗",place:"综合馆外",clue:"综合馆外的小路",
    request:"最后一圈总有人陪我跑。喏，那个叼着蓝飞盘、四只脚都快离地的就是。给它拍张冲线照吧！",
    detail:"让飞盘和它伸出来的前爪一起入镜。",focus:[.5,.47],detailAt:[.556,.443],pair:[.50,.813],
    line:"今天最先冲线的，还是四条腿的队友。",wide:"这张得贴在更衣室。谁再说跑不动了，就让他看看我们的小队长。",close:"这副认真的表情！它以为我每跑一圈，都会再陪它扔一次飞盘。"},
  {zone:"jimei",kind:4,role:"library",name:"阿鹭",title:"雨停在栏杆上",animal:"树麻雀",place:"三鉴湖",clue:"三鉴湖旁的树荫里",
    request:"我刚画完一整页白鹭，才发现栏杆上还有个小模特。它正盯着一颗快掉下来的水珠呢。",
    detail:"给右边那颗小水珠也留个位置。",focus:[.48,.49],detailAt:[.718,.73],
    line:"雨停了，一颗水珠还在等它。",wide:"连水珠都拍进去了。图书馆那排窗子，缩得比芝麻还小，就藏在里面。",close:"每根羽毛都蓬起来了。下一张借书卡，我想画一只圆滚滚的麻雀。"}
];
let fieldTrip=null;
function normalizeFrames(list) {
  if(!Array.isArray(list))return [];
  const result=[];
  const unit=(v,min,max,defaultValue)=>Number.isFinite(v)?Math.min(max,Math.max(min,v)):defaultValue;
  for(const e of encounters) {
    const a=list.find(q=>q?.zone===e.zone && typeof q.date==="string" && /^\d{4}\.\d{2}\.\d{2}$/.test(q.date));
    if(!a)continue;
    result.push({zone:e.zone,date:a.date,zoom:unit(a.zoom,1,1.85,1),x:unit(a.x,0,1,.5),y:unit(a.y,0,1,.5),
      note:typeof a.note==="string"?Array.from(a.note.replace(/[\r\n\t]+/g," ")).slice(0,48).join(""):""});
  }
  return result;
}
function episodeFrame(e) {
  return state.gameData.life.frames.find(f=>f.zone===e.zone);
}
function availableScenes() {
  const campus=campusBlueprint();
  return campus ? encounters.filter(e=>campus===USTC_WORLD?e.zone!=="jimei":e.zone===campus.key):[];
}
function currentScene(){
  return encounters.find(e=>e.zone===currentDistrict()?.key);
}
function sceneFriend(e){
  const home=CAMPUS_PLANS.find(d=>d.key===e.zone);
  for(const b of Object.values(state.gameData.buildings)){
    if(e.role==="library" && districtForSite(b.id)!==home)continue;
    for(const room of b.rooms){
      const p=room.people.find(q=>q.campusRole===e.role);
      if(p)return p;
    }
  }
  return null;
}
function sceneName(e){
  const p=sceneFriend(e);
  return p?getPersonDisplayName(p):e.name;
}
function sceneIcon(e){
  const id=e.role==="gym"?4:e.zone==="gaoxin"?15:e.zone==="east"?3:16;
  return campusFace(e.role,id);
}
function sceneSticker(e){
  return `<i class="wild-icon" aria-hidden="true" style="--species:${e.kind}"></i>`;
}
function memoryFromFrame(e,p) {
  const frame=episodeFrame(e);
  if(frame && p)rememberMeeting(p,"field-"+e.zone,"在"+e.place+"一起看过"+e.animal+"，留下了一张《"+e.title+"》。");
}
function meetAfterPicture(p) {
  // A guide may first meet you on a different side of the same campus.
  for(const e of availableScenes()){
    if(e.role===p.campusRole && episodeFrame(e) && p===sceneFriend(e))memoryFromFrame(e,p);
  }
}
function souvenirReply(p) {
  const event=p.experiences.find(q=>q.id.startsWith("field-"));
  const e=encounters.find(q=>event?.id==="field-"+q.zone);
  const frame=e&&episodeFrame(e);
  return frame ? (composedTogether(e,frame)?e.wide:e.close) : "";
}
function fieldGrid(){
  const grid=campusWays();
  if(!grid)return null;
  if(natureScene?.grid!==grid)natureScene={grid,list:findHabitats(campusFootprints(campusBlueprint()),grid)};
  return natureScene;
}
function sceneLocation(e) {
  const scene=fieldGrid();
  if(!scene)return null;
  if(!scene.spots)scene.spots=new Map();
  if(scene.spots.has(e.zone))return scene.spots.get(e.zone);
  const {grid,list}=scene;
  const area=CAMPUS_PLANS.find(d=>d.key===e.zone);
  const stop=districtStop(area);
  const group=grid.region[grid.near(stop)];
  const animals=list.filter(r=>r.kind===e.kind && currentDistrict(r.a)===area);
  animals.sort((a,b)=>distance(a.a,stop)-distance(b.a,stop));
  // Prefer the path with a clear line of sight from shore to the animal.
  const blocks=campusFootprints(campusBlueprint()).blocks;
  for(const r of animals){
    const middle={x:(r.a.x+r.b.x)*.5,y:(r.a.y+r.b.y)*.5};
    let target=null,best=Infinity;
    for(let d=65;d<=290;d+=10)for(let n=0;n<32;n++){
      const p={x:middle.x+Math.cos(n*Math.PI/16)*d,y:middle.y+Math.sin(n*Math.PI/16)*d};
      const i=grid.at(p);
      if(grid.region[i]!==group || currentDistrict(p)!==area)continue;
      const score=Math.abs(d-100)+distance(p,stop)*.27+(grid.cost[i]===10?0:26)+(p.y>middle.y+10?0:19);
      if(score>=best || distance(p,r.a)<64 || distance(p,r.b)<64 || behindCampusRoof(p,blocks,10))continue;
      best=score;target=grid.xy(i);
    }
    if(target){
      const result={animal:r,subject:middle,target};
      scene.spots.set(e.zone,result);return result;
    }
  }
  return null;
}
function frameNear(e) {
  if(!e || currentDistrict()?.key!==e.zone || isInsideBuildingView())return false;
  const loc=sceneLocation(e);
  return loc && distance(state.gameData.player,loc.subject)<=165 && !behindCampusRoof(state.gameData.player,campusFootprints(campusBlueprint()).blocks);
}
function startFieldTrip(e,force=false){
  if(!availableScenes().includes(e) || localSave.importing || state.editorEnabled)return;
  const origin=state.gameData;
  const place=sceneLocation(e);
  const d=CAMPUS_PLANS.find(v=>v.key===e.zone);
  if(!place){
    // Older modified maps may no longer have the original walkable shore.
    return openViewfinder(e);
  }
  if(!force && frameNear(e))return openViewfinder(e);
  if(isInsideBuildingView())exitBuilding();
  stopWalking();
  if(currentDistrict()!==d)shuttleTo(d);
  setSheet("half");
  if(state.view.scale<.54)setGameViewToDefaultFollow();
  function arrive(){
    if(state.gameData!==origin || state.homeOpen || state.editorEnabled || isInsideBuildingView() ||
       currentDistrict()!==d || distance(state.gameData.player,place.target)>16)return;
    setGameNotice("");openViewfinder(e);
  }
  if(distance(state.gameData.player,place.target)<12)return arrive();
  setMoveTargetFromClick(place.target,null,true);
  if(!state.moveTarget)return;
  state.arrivalAction=arrive;
  if(guidedPath) { nameTravel("去"+e.clue+"找"+e.animal);renderGamePanel({force:true});setGameNotice(""); }
  else setGameNotice("去"+e.clue+"找"+e.animal);
}
function wildlifeInvitation(r){
  const e=encounters.find(scene=>scene.kind===r.kind && scene.zone===currentDistrict(r.a)?.key);
  if(!e || !availableScenes().includes(e))return;
  const toast=byId("toast");
  const title=toast.textContent;
  const button=document.createElement("button");
  button.type="button";button.className="wild-invite";button.textContent=title;
  button.setAttribute("aria-label",title+" "+(episodeFrame(e)?"回看画片":"打开取景器"));
  button.dataset.tag=episodeFrame(e)?"看画片":"取景";
  toast.replaceChildren(button);
  clearTimeout(state.gameNoticeTimer);
  state.gameNoticeTimer=setTimeout(()=>{if(toast.contains(button))setGameNotice("");},7800);
  button.onclick=()=>{
    stopWalking();setGameNotice("");
    if(episodeFrame(e))openPicture(e);
    else startFieldTrip(e);
  };
}
function encounterLink() {
  const e=currentScene();
  if(!e)return "";
  const saved=episodeFrame(e);
  return `<button type="button" class="bare scene-bookmark" data-game-action="fieldNotes" aria-label="打开校园偶遇">
    ${sceneSticker(e)}<span>${saved?"我的画片":escapeHtml(sceneName(e))+"的邀约"}<b>${e.title}</b></span>
    ${ink(saved?"book":"camera")}</button>`;
}
function renderFieldAlbum(body,selected=null) {
  const scenes=availableScenes(),here=currentScene();
  const collected=scenes.filter(e=>episodeFrame(e)).length;
  const first=selected || here || scenes[0];
  if(!first)return;
  const district=e=>CAMPUS_PLANS.find(q=>q.key===e.zone);
  const row=e=>{
    const f=episodeFrame(e);
    return `<button class="encounter-row" data-encounter="${e.zone}" type="button">
      ${f?`<span class="field-thumb"><canvas width="140" height="140" data-thumb="${e.zone}"></canvas></span>`:sceneSticker(e)}
      <span><strong>${e.title}</strong><small>${district(e).area} · ${f?f.date:e.clue}</small></span>
      <em>${f?"回看":"读邀约"}</em>${ink("next")}</button>`;
  };
  const saved=episodeFrame(first);
  const story=first.familiar&&sceneFriend(first)?.experiences.some(a=>a.id==="story")?first.familiar:first.request;
  body.scrollTop=0;
  body.innerHTML=`<div class="field-summary"><b>校园偶遇</b><span>已收好 ${collected} / ${scenes.length} 张</span></div>
    <div class="field-invite">
      ${saved?`<div class="cameo-print"><canvas data-thumb="${first.zone}" width="360" height="360"></canvas></div>`:'<div class="field-cameo" aria-hidden="true"></div>'}
      <div class="field-letter"><small>${district(first).area} · ${first.place}</small>
      <h3>${first.title}</h3>
      <p>${saved?escapeHtml(saved.note||first.line):story}</p>
      <div>${sceneIcon(first)}<b>${escapeHtml(sceneName(first))}</b></div></div>
    </div>
    <button class="mem-button main wide" type="button" data-encounter="${first.zone}">${ink(saved?"book":"camera")}${saved?"翻开画片":(first!==here?"坐校车去"+district(first).area+"找"+first.animal:"去找"+first.animal)}</button>
    <p class="book-sub field-tip">${saved?"再翻一翻，也可以重新取景。":"用游戏里的相机取景。没有限时，不需要上传照片。"}</p>
    <div class="field-list">${scenes.filter(e=>e!==first).map(row).join("")}</div>`;
  body.onclick=event=>{
    const entry=event.target.closest("[data-encounter]");
    if(!entry)return;
    const e=scenes.find(q=>q.zone===entry.dataset.encounter);
    if(!e || state.gameData!==game)return;
    if(e!==first && !episodeFrame(e)){
      renderFieldAlbum(body,e);
      body.querySelector(".main").focus({preventScroll:true});
      return;
    }
    byId("journeyDialog").close();
    if(episodeFrame(e))openPicture(e);
    else startFieldTrip(e);
  };
  const game=state.gameData;
  for(const canvas of body.querySelectorAll("[data-thumb]")){
    const e=scenes.find(a=>a.zone===canvas.dataset.thumb);
    const f=episodeFrame(e);
    void fieldArt().then(img=>{if(canvas.isConnected)paintCloseUp(canvas,img,e,f);}).catch(()=>{});
  }
}
let fieldImage=null;
function fieldArt(){
  if(!fieldImage){
    const img=new Image();
    img.src="./assets/field-notes.webp";
    fieldImage=img.decode().then(()=>img).catch(error=>{fieldImage=null;throw error;});
  }
  return fieldImage;
}
// Crops are relative to a square, independent of DPI, zoom and viewport.
function photoBounds(f){
  const size=1/f.zoom;
  return {u:(1-size)*f.x,v:(1-size)*f.y,size};
}
function composedTogether(e,f) {
  const {u,v,size}=photoBounds(f);
  return [e.detailAt,e.pair].filter(Boolean).every(([x,y])=>x>=u+.012&&x<=u+size-.012&&y>=v+.012&&y<=v+size-.012);
}
function drawCloseUp(g,img,e,f,x,y,w) {
  const id=encounters.indexOf(e);
  const {u,v,size}=photoBounds(f);
  const step=img.naturalWidth/3,span=step-6;
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality="high";
  g.drawImage(img,(id%3)*step+3+span*u,Math.floor(id/3)*step+3+span*v,span*size,span*size,x,y,w,w);
}
function paintCloseUp(canvas,img,e,f) {
  drawCloseUp(canvas.getContext("2d"),img,e,f,0,0,canvas.width);
}
function pictureDate(){
  return getLocalDateKey().replaceAll("-",".");
}
function closeUpFilename(e,f){
  return "校园回忆录-"+e.title+"-"+f.date+".png";
}
function shotMetadata(e) {
  const zone=CAMPUS_PLANS.find(d=>d.key===e.zone);
  return (zone.key==="jimei"?"厦门理工":"中科大")+" · "+zone.area+" · "+e.place;
}
function printPicture(e,f,img){
  const card=document.createElement("canvas");
  const g=card.getContext("2d");
  card.width=1080;card.height=1400;
  g.fillStyle="#fffaf0";g.fillRect(0,0,1080,1400);
  drawCloseUp(g,img,e,f,54,54,972);
  g.strokeStyle="#684a2d22";g.lineWidth=3;g.strokeRect(54,54,972,972);
  g.fillStyle="#145446";g.font="900 66px KaiTi, STKaiti, serif";
  g.fillText(e.title,58,1130);
  g.fillStyle="#355f53";g.font="36px Microsoft YaHei,sans-serif";
  const words=Array.from(f.note||e.line);
  const lines=[];
  while(words.length){
    const n=words.length<=25?words.length:Math.ceil(words.length/2);
    const line=words.splice(0,n);
    if(words.length&&/^[，。、！？…」]/.test(words[0]))line.push(words.shift());
    lines.push(line.join(""));
  }
  lines.slice(0,2).forEach((line,i)=>g.fillText(line,60,1209+52*i,950));
  g.strokeStyle="#d7c7ac";g.lineWidth=2;g.setLineDash([10,8]);g.beginPath();g.moveTo(58,1304);g.lineTo(1022,1304);g.stroke();g.setLineDash([]);
  g.fillStyle="#6a7368";g.font="bold 30px Microsoft YaHei, sans-serif";g.fillText(shotMetadata(e),60,1360,710);
  g.textAlign="right";g.font="bold 35px Georgia, serif";g.fillText(f.date,1017,1361);
  g.save();g.translate(902,1094);g.rotate(-.085);
  g.strokeStyle=g.fillStyle="#bf5e34";g.lineWidth=2.5;
  g.strokeRect(-112,-35,224,70);g.strokeRect(-105,-28,210,56);
  g.textAlign="center";g.font="bold 33px KaiTi, STKaiti, serif";
  // Explicit centres keep the characters inside the seal even with fallback fonts.
  Array.from("校园回忆录").forEach((letter,i)=>g.fillText(letter,38*(i-2),11,35));
  g.restore();
  return card;
}
function downloadPicture(session) {
  if(session!==fieldTrip || !session.image || session.phase!=="print")return;
  try{
    const {e,frame,image}=session;
    const c=printPicture(e,frame,image);
    const a=document.createElement("a");
    a.href=c.toDataURL("image/png");
    a.download=closeUpFilename(e,frame);
    a.click();
  }catch{
    byId("shotStatus").textContent="浏览器限制了图片导出。手记仍在本机，可从本机预览地址打开游戏后拍摄和导出。";
  }
}

function openPicture(e){return startCamera(e,true);}
function openViewfinder(e){return startCamera(e,false);}
async function startCamera(e,printed) {
  if(!availableScenes().includes(e)||localSave.importing||state.editorEnabled||state.homeOpen)return;
  stopWalking();setGameNotice("");
  const saved=episodeFrame(e);
  const session=fieldTrip={e,game:state.gameData,phase:"loading",image:null,frame:saved?{...saved}:
    {zone:e.zone,date:pictureDate(),x:e.focus[0],y:e.focus[1],zoom:1.08,note:""}};
  const dlg=byId("fieldDialog");
  byId("fieldTitle").textContent=e.title;
  byId("fieldWhere").textContent=shotMetadata(e);
  byId("fieldInside").replaceChildren();
  byId("fieldFooter").replaceChildren();
  dlg.dataset.phase="loading";
  if(!dlg.open)dlg.showModal();
  try{
    session.image=await fieldArt();
    if(fieldTrip!==session || !dlg.open || state.gameData!==session.game)return;
    if(printed && saved)reviewPicture(session,true);
    else framePicture(session);
  }catch{
    if(fieldTrip!==session)return;
    byId("fieldInside").innerHTML='<p class="book-sub">画片没有加载好，手记中的内容都还在。</p>';
    byId("fieldFooter").innerHTML='<button class="mem-button main wide" type="button" id="fieldRetry">再试一次</button>';
    byId("fieldRetry").onclick=()=>void startCamera(e,printed);
  }
}
function framePicture(session) {
  const {e,frame,image}=session;
  const dlg=byId("fieldDialog");
  session.phase=dlg.dataset.phase="shoot";
  const area=byId("fieldInside");
  area.innerHTML=`<div class="finder">
    <canvas id="finderScene" width="736" height="736" tabindex="0" aria-label="${e.animal}的取景器，拖动或按方向键构图，回车拍摄"></canvas>
    <div class="finder-grid" aria-hidden="true"></div>
    <div class="corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <span class="finder-lens">● <output id="finderPower"></output></span>
    <span class="focus-box"></span>
    <span class="finder-lead">拖动画面调整构图</span>
  </div>
  <div class="zoom-row">
    <button type="button" class="bare" id="fieldMinus" aria-label="拉远">${ink("minus")}</button>
    <input type="range" min="100" max="185" step="1" id="fieldZoom" aria-label="变焦">
    <button type="button" class="bare" id="fieldPlus" aria-label="拉近">${ink("plus")}</button>
  </div>
  <p class="composition">${e.detail}</p>`;
  byId("fieldFooter").innerHTML=`<button type="button" class="bare" id="fieldReset">${ink("turn")}全景</button>
    <button type="button" class="shutter" id="fieldShutter" aria-label="按下快门" title="按下快门">${ink("camera")}</button>
    <button type="button" class="bare" id="fieldAuto">${ink("locate")}帮我拍</button>`;
  const canvas=byId("finderScene"),slider=byId("fieldZoom");
  const focus=area.querySelector(".focus-box");
  const draw=(changed=false)=>{
    slider.value=Math.round(frame.zoom*100);
    byId("finderPower").textContent=frame.zoom.toFixed(2)+"×";
    paintCloseUp(canvas,image,e,frame);
    const {u,v,size}=photoBounds(frame);
    focus.style.left=clamp((e.focus[0]-u)/size*100,12,88)+"%";
    focus.style.top=clamp((e.focus[1]-v)/size*100,12,88)+"%";
    focus.classList.toggle("held",composedTogether(e,frame));
    if(changed)area.querySelector(".finder-lead").hidden=true;
  };
  const zoom=z=>{
    frame.zoom=clamp(Math.round(z*100),100,185)/100;
    draw(true);
  };
  const travel=(dx,dy)=>{
    if(frame.zoom<=1)frame.zoom=1.12;
    const remaining=frame.zoom-1;
    frame.x=clamp(frame.x-dx/remaining,0,1);
    frame.y=clamp(frame.y-dy/remaining,0,1);
    draw(true);
  };
  const take=auto=>{
    if(session!==fieldTrip || session.phase!=="shoot")return;
    if(auto)Object.assign(frame,{zoom:1.05,x:e.focus[0],y:e.focus[1]});
    frame.date=pictureDate();
    reviewPicture(session,false);
  };
  byId("fieldMinus").onclick=()=>zoom(frame.zoom-.12);
  byId("fieldPlus").onclick=()=>zoom(frame.zoom+.12);
  slider.oninput=()=>zoom(Number(slider.value)/100);
  byId("fieldReset").onclick=()=>{frame.x=e.focus[0];frame.y=e.focus[1];zoom(1);};
  byId("fieldShutter").onclick=()=>take(false);
  byId("fieldAuto").onclick=()=>take(true);
  const points=new Map();
  let span=0;
  const length=()=>{const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y);};
  canvas.onpointerdown=event=>{
    if(event.button!==0)return;
    canvas.setPointerCapture(event.pointerId);
    points.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(points.size===2)span=length();
  };
  canvas.onpointermove=event=>{
    const p=points.get(event.pointerId);
    if(!p)return;
    const dx=event.clientX-p.x,dy=event.clientY-p.y;
    p.x=event.clientX;p.y=event.clientY;
    if(points.size===2){
      const d=length();if(span>3)zoom(frame.zoom*d/span);
      span=d;
    }else if(points.size===1 && (dx||dy)){
      travel(dx/canvas.clientWidth,dy/canvas.clientHeight);
    }
  };
  canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=event=>points.delete(event.pointerId);
  canvas.onwheel=event=>{event.preventDefault();zoom(frame.zoom+(event.deltaY>0?-.06:.06));};
  canvas.onkeydown=event=>{
    const dir={ArrowLeft:[-.035,0],ArrowRight:[.035,0],ArrowUp:[0,-.035],ArrowDown:[0,.035]}[event.key];
    if(dir)travel(...dir);
    else if(event.key==="Enter"||event.key===" ")take(false);
    else if(event.key==="+"||event.key==="-")zoom(frame.zoom+(event.key==="+"?.1:-.1));
    else return;
    event.preventDefault();event.stopPropagation();
  };
  draw();area.scrollTop=0;
  canvas.focus({preventScroll:true});
}
function reviewPicture(session,saved) {
  if(!session || session!==fieldTrip)return;
  const {e,frame,image}=session;
  const area=byId("fieldInside"),footer=byId("fieldFooter");
  session.phase=byId("fieldDialog").dataset.phase=saved?"print":"develop";
  const original=episodeFrame(e);
  const response=composedTogether(e,frame)?e.wide:e.close;
  area.innerHTML=`<div class="print-sheet">
    <canvas width="728" height="728" aria-label="${e.title}"></canvas>
    ${saved ? `<p>${escapeHtml(frame.note||e.line)}</p>` :
      `<label class="picture-words">${ink("pencil")}<textarea rows="2" id="fieldNote" maxlength="48" aria-label="画片短句，可选，限 48 字" autocomplete="off" placeholder="${e.line}">${escapeHtml(frame.note)}</textarea></label>`}
    <div><b>校园回忆录</b><time>${frame.date}</time></div>
  </div>${saved?`<div class="reply-note">${sceneIcon(e)}<div><strong>${escapeHtml(sceneName(e))}</strong><p>${response}</p></div></div>`:""}
  <p id="shotStatus" role="status">${saved?"":original?"确认收好后，旧画片会替换。":"可以给画片写一句话，留空也可以。"}</p>`;
  paintCloseUp(area.querySelector("canvas"),image,e,frame);
  footer.innerHTML=`<button class="bare" type="button" id="fieldRetake">${ink("camera")}重拍</button>
    ${saved?'<button class="bare" id="fieldAlbum" type="button">'+ink("book")+'画册</button>':""}
    <button class="mem-button main" type="button" id="fieldKeep">${ink(saved?"download":"book")}${saved?"保存图片":original?"替换画片":"收进手记"}</button>`;
  const note=byId("fieldNote");
  const keep=byId("fieldKeep");
  if(note)note.oninput=()=>{
    frame.note=note.value.replace(/[\r\n\t]+/g," ");
    byId("shotStatus").textContent=(original?"替换后会更新原画片 · ":"画片短句 · ")+note.value.length+" / "+note.maxLength;
  };
  byId("fieldRetake").onclick=()=>framePicture(session);
  if(saved) {
    byId("fieldAlbum").onclick=()=>{
      byId("fieldDialog").close();
      showJourney("frames");
    };
    keep.onclick=()=>downloadPicture(session);
  }else {
    keep.onclick=()=>{
      if(session!==fieldTrip||session.game!==state.gameData || session.phase!=="develop"||localSave.importing)return;
      frame.note=frame.note.trim();
      const life=state.gameData.life;
      const first=!episodeFrame(e);
      life.frames=normalizeFrames([frame,...life.frames]);
      if(first)life.materials++;
      memoryFromFrame(e,sceneFriend(e));
      markGameDirty({keepExplorationCache:true});
      renderGamePanel({force:true});
      queueDraw();
      reviewPicture(session,true);
      byId("shotStatus").textContent=first?"新画片已收进手记 · 材料 +1":"画片已更新";
    };
  }
  area.scrollTop=0;
  keep.focus({preventScroll:true});
}
function bindFieldNotes(){
  document.body.insertAdjacentHTML("beforeend",`
    <dialog id="fieldDialog" class="field-dialog" aria-labelledby="fieldTitle">
      <header class="field-head"><div><small id="fieldWhere"></small><h2 id="fieldTitle"></h2></div>
        <button type="button" class="bare modal-x" id="fieldClose" aria-label="关闭画片">${ink("close")}</button></header>
      <section id="fieldInside"></section>
      <footer id="fieldFooter"></footer>
    </dialog>`);
  const dlg=byId("fieldDialog");
  byId("fieldClose").onclick=()=>dlg.close();
  dlg.onclose=()=>{
    if(dlg.open)return;
    fieldTrip=null;
    byId("fieldInside").replaceChildren();
    byId("fieldFooter").replaceChildren();
  };
}
