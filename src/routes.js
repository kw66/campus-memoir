// Navigation for built-in campuses.
// A uniform grid in map coordinates. Both manual and automatic walking consult
// the same occupied cells. Rendering scale, foliage and time have no effect here.
let activeWays=null;
const WALK_UNIT=5;
function campusWays() {
  const c=campusBlueprint();
  if (!c || !state.mapImage || state.editorEnabled) return null;
  const geometry=getSelectedEditData();
  if(activeWays?.geometry===geometry && activeWays.bounds===state.structureBoundsCache && activeWays.c===c) return activeWays.grid;
  const layout=campusFootprints(c);
  activeWays={c,geometry,bounds:state.structureBoundsCache,grid:null};
  // Custom bases, edited collisions and imported material keep the editor's own solver.
  if(state.mapNaturalSize.width!==layout.width || state.mapNaturalSize.height!==layout.height ||
     !matchesCampusLayout(layout,geometry))return null;
  activeWays.grid=createWalkingGrid(layout);
  return activeWays.grid;
}

function matchesCampusLayout(layout,geometry) {
  return !geometry.cropPolygon.length && !geometry.judgementStrokes.length && !geometry.backgroundStrokes.length &&
    layout.regions.length===geometry.structureRegions.length && geometry.structureRegions.every((r,i)=>{
      const original=layout.regions[i];
      if(!r.visible || r.id!==original.id || r.type!==original.type || r.walkable!==original.walkable ||
          r.areas.length!==1 || r.eraseAreas?.length)return false;
      const area=r.areas[0],base=original.areas[0];
      return area.kind===base.kind && (base.kind!=="line" || area.width===base.width) &&
        area.points?.length===base.points.length && area.points.every((v,j)=>distance(v,base.points[j])<.01);
    });
}

function createWalkingGrid(layout) {
  const cell=WALK_UNIT;
  const canvas=document.createElement("canvas");
  const w=canvas.width=Math.ceil(layout.width/cell),h=canvas.height=Math.ceil(layout.height/cell);
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  ctx.scale(1/cell,1/cell);
  ctx.lineJoin=ctx.lineCap="round";
  for(const b of layout.borders || [layout.border]){traceShape(ctx,b);ctx.fillStyle="#333";ctx.fill();}
  ctx.globalCompositeOperation="source-atop";
  function road(p,width) {
    ctx.strokeStyle="#fff";ctx.lineWidth=width;traceShape(ctx,p,0,false);ctx.stroke();
  }
  for(const r of layout.roads)road(r.p,[8,11,19,26][r.type]);
  function block(p,width){
    ctx.lineWidth=width;traceShape(ctx,p);ctx.fill();ctx.stroke();
  }
  ctx.globalCompositeOperation="destination-out";
  for(const q of layout.waters)block(q.p,6);
  ctx.globalCompositeOperation="source-over";
  for(const p of layout.bridges)road(p,15);
  for(const p of layout.links||[])road(p,24);
  ctx.globalCompositeOperation="destination-out";
  for(const b of layout.blocks)if(b.kind!=="gate")block(b.p,6);
  const rgba=ctx.getImageData(0,0,w,h).data;
  const cost=new Uint8Array(w*h);
  const region=new Int32Array(cost.length);
  const queue=new Int32Array(cost.length);
  const space=new Map();
  for(let i=0;i<cost.length;i++)if(rgba[i*4+3]>145)cost[i]=rgba[i*4]>145?10:14;
  // Keep track of disconnected courtyards and water on either side of a bridge.
  let label=0;
  const steps=[1,-1,w,-w];
  for(let i=0;i<cost.length;i++){
    if(!cost[i]||region[i])continue;
    region[i]=++label;
    let head=0,tail=1;
    queue[0]=i;
    while(head<tail){
      const k=queue[head++];
      for(const d of steps) {
        const v=k+d;
        if(cost[v]&&!region[v]){region[v]=label;queue[tail++]=v;}
      }
    }
    space.set(label,tail);
  }
  const at=p=>p.x>=0&&p.y>=0&&p.x<w*cell&&p.y<h*cell ? Math.floor(p.y/cell)*w+Math.floor(p.x/cell):-1;
  const xy=i=>({x:(i%w+.5)*cell,y:(Math.floor(i/w)+.5)*cell});
  const near=(p,component=0,range=90)=>{
    const home=at(p);
    if(cost[home]&&(!component || component===region[home]))return home;
    let best=-1,score=Infinity;
    for(let y=Math.max(1,Math.floor((p.y-range)/cell));y<Math.min(h-1,(p.y+range)/cell);y++) {
      for(let x=Math.max(1,Math.floor((p.x-range)/cell));x<Math.min(w-1,(p.x+range)/cell);x++){
        const i=y*w+x;
        if(component?region[i]!==component:!(space.get(region[i])>500))continue;
        const d=(p.x-(x+.5)*cell)**2+(p.y-(y+.5)*cell)**2;
        if(d<score){score=d;best=i;}
      }
    }
    return best;
  };
  // Supercover traversal. A diagonal cannot squeeze through two blocked corners.
  function clear(a,b) {
    let i=at(a);
    const to=at(b);
    if(!cost[i] || !cost[to] || region[i]!==region[to])return false;
    const dx=b.x-a.x,dy=b.y-a.y;
    const sx=Math.sign(dx),sy=Math.sign(dy);
    const wx=cell/Math.abs(dx),wy=cell/Math.abs(dy);
    let tx=dx ? ((Math.floor(a.x/cell)+(sx>0?1:0))*cell-a.x)/dx : Infinity;
    let ty=dy ? ((Math.floor(a.y/cell)+(sy>0?1:0))*cell-a.y)/dy : Infinity;
    let limit=w+h;
    while(i!==to && limit-->0){
      const moreX=i%w!==to%w,moreY=Math.floor(i/w)!==Math.floor(to/w);
      if(moreX&&moreY&&Math.abs(tx-ty)<1e-7){
        if(!cost[i+sx]||!cost[i+sy*w])return false;
        i+=sx+sy*w;tx+=wx;ty+=wy;
      } else if(moreX && (!moreY || tx<ty)){i+=sx;tx+=wx;}
      else {i+=sy*w;ty+=wy;}
      if(!cost[i])return false;
    }
    return i===to;
  }
  return {w,h,cost,region,space,at,xy,near,clear,queue,parent:new Int32Array(cost.length),best:new Int32Array(cost.length)};
}


// A held direction must never turn into a step backwards or an unsolicited
// sidestep. Sweep the whole segment (including fast rides), then try only the
// two components the player actually pressed. The grid includes corner tests.
function moveWithKeys(grid,from,dx,dy) {
  const clear=grid ? end=>grid.clear(from,end) : end=>{
    const n=Math.max(1,Math.ceil(distance(from,end)/2));
    for(let i=1;i<=n;i++)if(!canPlayerMoveTo({
      x:from.x+(end.x-from.x)*i/n,y:from.y+(end.y-from.y)*i/n
    }))return false;
    return true;
  };
  const end={x:from.x+dx,y:from.y+dy};
  if(clear(end))return end;
  if(dx && dy) {
    const x={x:end.x,y:from.y},y={x:from.x,y:end.y};
    if(clear(x))return x;
    if(clear(y))return y;
  }
  // Stop at the last free point, independent of the current frame duration.
  let lo=0,hi=1;
  for(let n=0;n<12;n++) {
    const mid=(lo+hi)/2;
    if(clear({x:from.x+dx*mid,y:from.y+dy*mid}))lo=mid;
    else hi=mid;
  }
  return lo*Math.hypot(dx,dy)<MOVE_APPLY_MIN_DISTANCE ? null : {x:from.x+dx*lo,y:from.y+dy*lo};
}

// A* on the active connected component. The queue is an indexed binary heap.
// Paths favour campus roads, with a higher walking cost for grass and courtyards.
function campusRoute(g,from,to) {
  const {w,cost,region,at,xy,parent,best,queue:heap,clear}=g;
  if(clear(from,to))return [to];
  const start=at(from),end=at(to);
  if(!cost[start]||!cost[end]||region[start]!==region[end])return null;
  const rank=g.rank ||= new Int32Array(cost.length);
  const slot=g.slot ||= new Int32Array(cost.length);
  const goalX=end%w,goalY=Math.floor(end/w);
  best.fill(2147483647);
  slot.fill(-1);
  let count=0;
  function set(i,node) {heap[i]=node;slot[node]=i;}
  function offer(node,dist,prev) {
    parent[node]=prev;
    best[node]=dist;
    const dx=Math.abs(node%w-goalX),dy=Math.abs(Math.floor(node/w)-goalY);
    rank[node]=dist+10*Math.max(dx,dy)+4*Math.min(dx,dy);
    let i=slot[node]<0?count++:slot[node];
    while(i>0) {
      const j=(i-1)>>1;
      if(rank[heap[j]]<=rank[node])break;
      set(i,heap[j]);i=j;
    }
    set(i,node);
  }
  function pop() {
    const first=heap[0],last=heap[--count];
    slot[first]=-2;
    if(count){
      let i=0;
      while(i*2+1<count){
        let child=2*i+1;
        if(child+1<count && rank[heap[child+1]]<rank[heap[child]])child++;
        if(rank[heap[child]]>=rank[last])break;
        set(i,heap[child]);i=child;
      }
      set(i,last);
    }
    return first;
  }
  offer(start,0,-1);
  while(count) {
    const here=pop();
    if(here===end)break;
    for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++) {
      const node=here+y*w+x;
      if(!cost[node]||slot[node]===-2)continue;
      if(x&&y && (!cost[here+x]||!cost[here+y*w]))continue;
      const d=best[here]+cost[node]+(x&&y?4:0);
      if(d<best[node])offer(node,d,here);
    }
  }
  if(slot[end]!==-2)return null;
  const route=[to];
  for(let k=end;k!==-1;k=parent[k])route.push(xy(k));
  const result=[];
  let pivot=from,i=route.length-1;
  while(i>=0){
    let j=Math.max(0,i-28);
    while(j<i&&!clear(pivot,route[j]))j++;
    if(!clear(pivot,route[j]))return null;
    result.push(pivot=route[j]);
    i=j-1;
  }
  return result;
}

// Stop at an accessible edge, with some space between the walker and the wall.
function campusLanding(g,point,building,exact=false,origin=state.gameData.player) {
  const group=g.region[g.at(origin)];
  if(!group)return null;
  if(!building) {
    if(g.region[g.at(point)]===group)return point;
    const index=g.near(point,group,exact?12:68);
    return index<0 ? null:g.xy(index);
  }
  const areas=getRegionAreas(building);
  const bounds=getRegionLabelBounds(areas);
  if(!bounds)return null;
  const range=getInteractionRadiusForStructure(building)-MOVE_TARGET_STOP_DISTANCE-1;
  let answer=null,best=Infinity;
  for(let y=Math.max(0,Math.floor((bounds.top-range)/WALK_UNIT));y<(bounds.bottom+range)/WALK_UNIT;y++) {
    for(let x=Math.max(0,Math.floor((bounds.left-range)/WALK_UNIT));x<(bounds.right+range)/WALK_UNIT;x++) {
      const index=y*g.w+x;
      if(g.region[index]!==group)continue;
      const pos=g.xy(index),d=distanceToRegion(pos,areas,building);
      if(d>range)continue;
      const score=distance(pos,origin)*.3+distance(pos,point)*.4-
        (pos.y-point.y)*.12+Math.abs(d-(building.walkable?0:15))+(g.cost[index]===10?0:10);
      if(score<best){answer=pos;best=score;}
    }
  }
  return answer;
}
function beginCampusRoute(g,point,building,exact,destination) {
  const origin=state.gameData.player;
  const next=campusLanding(g,point,building,exact);
  const path=next && campusRoute(g,origin,next);
  if(!path?.length){
    stopWalking();
    setGameNotice("这里没有连通的小路，换一处再试试。");
    queueDraw();
    return false;
  }
  state.freeView=false;
  setMoveTarget(next);
  state.moveTargetPath=path;
  state.destinationKey=destination;
  state.movementKeys.clear();
  const length=path.reduce((sum,p,i)=>sum+distance(p,i?path[i-1]:origin),0);
  beginTravel(path,length,destination);
  state.walkRemaining=5+length*2/Math.max(1,origin.walkSpeed*WALK_SPEED_FACTOR);
  updateNearbyGameContext();
  renderGamePanel();
  startGameLoop();
  queueDraw();
  return true;
}


function shuttleTo(d) {
  if(!d || d.key==="jimei" || campusBlueprint()!==USTC_WORLD || state.editorEnabled || localSave.importing)return;
  if(isInsideBuildingView())exitBuilding();
  stopWalking();
  const target=districtStop(d);
  const grid=campusWays();
  const stop=grid?.near(target);
  if(grid && stop<0)return setGameNotice("站点暂时无法停靠");
  Object.assign(state.gameData.player,grid?grid.xy(stop):target);
  state.freeView=false;
  updateNearbyGameContext();
  markGameDirty({keepExplorationCache:true});
  if(state.view.scale<.5)setGameViewToDefaultFollow();
  else followPlayer();
  setSheet("half");
  renderGamePanel({force:true});
  setGameNotice("校车到站 · "+d.area);
  queueDraw();
}

// Travel is transient. It never goes into the save file or a character prompt.
let guidedPath=null;
function bindTravel(){
  byId("mapToolbar").insertAdjacentHTML("beforeend",`
    <div id="pathWidget" hidden>
      <button type="button" id="pathFollow" class="bare" title="跟随人物">${ink("trail")}<span id="pathPlace"></span>
        <i><b id="pathFilled"></b></i></button>
      <button type="button" id="pathEnd" class="bare" title="在这里停下" aria-label="停止寻路">${ink("close")}</button>
    </div>`);
  byId("pathFollow").onclick=()=>{state.freeView=false;followPlayer();queueDraw();};
  byId("pathEnd").onclick=()=>{
    stopWalking();
    state.freeView=false;
    followPlayer();
    updateNearbyGameContext();
    renderGamePanel({force:true});
    setGameNotice("在这里歇一会儿");queueDraw();
  };
}
function clearTravel(){
  if(!guidedPath)return;
  guidedPath=null;
  const box=byId("pathWidget");
  if(box)box.hidden=true;
  if(state.gameNotice?.startsWith("前往"))setGameNotice("");
  refreshAfterTravel();
}
function refreshAfterTravel(){
  if(!state.showingWalk)return;
  state.showingWalk=false;
  // stopWalking can be called while the school and controls are switching.
  // Refresh only after the synchronous action finishes.
  queueMicrotask(()=>{
    if(memoryUI.panel==="travelling" && !guidedPath && !state.homeOpen && !state.loadingSchool && !state.editorEnabled && state.mapImage)renderGamePanel({force:true});
  });
}
function beginTravel(path,length,destination){
  if(length<76 || !path.length || isInsideBuildingView())return;
  const game=state.gameData;
  const id=destination.slice(destination.indexOf(":")+1);
  const region=destination.startsWith("structure:") && getStructureRegionById(id);
  const pin=destination.startsWith("photoSpot:") && game.photoSpots.find(s=>s.id===id);
  const title=region ? getBuildingDisplayName(region,game.buildings[id]):pin ? getPhotoSpotDisplayName(pin):"选中的位置";
  const end=path[path.length-1];
  const suffix=new Float64Array(path.length);
  for(let i=path.length-2;i>=0;i--)suffix[i]=suffix[i+1]+distance(path[i],path[i+1]);
  guidedPath={path,game,length,end,suffix,walked:0,title,district:currentDistrict(end),region,pin};
  byId("pathWidget").hidden=false;
  byId("pathFilled").style.transform="scaleX(0)";
  nameTravel(title);
}
function nameTravel(title) {
  if(!guidedPath)return;
  guidedPath.title=title;
  byId("pathPlace").textContent=title;
  byId("pathFollow").setAttribute("aria-label","前往"+title+"，点此跟随");
  byId("pathFollow").title="前往"+title+" · 点此跟随";
}
function showTravelProgress(){
  const trip=guidedPath;
  if(!trip)return;
  if(trip.game!==state.gameData || !state.moveTarget || isInsideBuildingView()){
    clearTravel();
    return;
  }
  const i=state.moveTargetPathIndex;
  const remain=distance(state.gameData.player,getActiveMoveTargetPoint())+(trip.suffix[i]||0);
  trip.walked=Math.max(trip.walked,trip.length-remain);
  byId("pathFilled").style.transform="scaleX("+Math.min(1,trip.walked/trip.length)+")";
}
function keepRouteWhileLooking(){
  if(!guidedPath)stopWalking();
  else state.movementKeys.clear();
}
function travelPage(trip) {
  const d=trip.district;
  const heading=trip.guide ? trip.guide.label+"同行" : "在路上";
  const line=trip.guide ? trip.guide.line:"想换条路，点一下新的目的地就好。";
  return `<section class="memory-page quiet en-route">
    <div class="section-kicker">${ink("trail")}${escapeHtml(heading)}</div>
    <div class="notebook-head"><h2 class="mem-title">${escapeHtml(trip.title)}</h2></div>
    <div class="opening"><div class="sketch ${d.theme}" aria-hidden="true"></div>
      <p class="aside-copy">${escapeHtml(d.area)} · ${line}</p>
    </div>
    ${trip.guide?`<div class="encounter">${campusFace(trip.guide.role)}<div><strong>${escapeHtml(trip.guide.label)}</strong><p>${riding()?"你先骑过去，咱们门口见。":"我们走这边。"}</p></div></div>`:""}</section>`;
}
