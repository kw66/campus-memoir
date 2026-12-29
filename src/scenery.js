// Keep the drawing and the tap target in the same, CSS-pixel coordinate space.
const picks = [];
const markerBounds = [];
let actorHit = null;
function markerUnderPointer(point) {
  for (let i=picks.length-1; i>=0; i--) {
    const box = picks[i];
    if (point.x>=box.x && point.y>=box.y && point.x<=box.x+box.w && point.y<=box.y+box.h) return box;
  }
  const a=actorHit;
  return a && point.x>=a.x && point.x<=a.x+a.w && point.y>=a.y && point.y<=a.y+a.h ? a : null;
}

function inspectMapMarker(point) {
  const hit = markerUnderPointer(point);
  if (!hit) return false;
  hit.open();
  return true;
}

// Reserve the actual control footprints. Mobile sheet height and zoom can change independently.
function beginMarkerFrame() {
  picks.length = 0;
  actorHit = null;
  markerBounds.length = 0;
  if (!showMapAnnotations()) return;
  const inside = isInsideBuildingView();
  const player = inside ? interiorToScreen(getInteriorPlayer()) : imageToScreen(state.gameData.player);
  const s = studentScale(inside ? getInteriorCanvasRect().scale : state.view.scale);
  const half=riding()?34:24, top=riding()?80:69;
  markerBounds.push({x:player.x-half*s,y:player.y-top*s,w:half*2*s,h:(top+8)*s});
  const canvas = els.mapCanvas.getBoundingClientRect();
  for (const control of [els.mapActions, els.mapToolbar, byId("mapTools"), byId("mapLegend"), byId("sheetGrip"),byId("roomTools")]) {
    const r = control.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    markerBounds.push({x:r.left-canvas.left,y:r.top-canvas.top,w:r.width,h:r.height});
  }
}

function showSpot(spot) {
  const walk = () => {
    if (state.currentNearbyPhotoSpotId===spot.id) {
      selectNearbyInteraction("photoSpot:"+spot.id);
      state.freeView=false;
      followPlayer();
      queueDraw();
    } else setMoveTargetFromClick(spot);
  };
  if (spot.photos.length) openViewer(spot.photos,getPhotoSpotDisplayName(spot),0,walk);
  else walk();
}

function claimMarker(x,y,w,h) {
  const {width,height} = state.canvasSize;
  if (x<3 || y<3 || x+w>width-3 || y+h>height-3) return false;
  if (markerBounds.some(b=>x<b.x+b.w+5 && y<b.y+b.h+5 && x+w>b.x-5 && y+h>b.y-5)) return false;
  markerBounds.push({x,y,w,h});
  return true;
}

// Width in the actual canvas font matters, especially for the numeric suffix in 拍照点01.
function markerCaption(ctx,title,width) {
  if (ctx.measureText(title).width<=width) return [title];
  const lines = [""];
  for (const char of title) {
    const i=lines.length-1;
    if (ctx.measureText(lines[i]+char).width<=width) lines[i]+=char;
    else if (i===0) lines.push(char);
    else {
      const tail = Array.from(lines[1]);
      while (tail.length && ctx.measureText(tail.join("")+"…").width>width) tail.pop();
      lines[1] = tail.join("")+"…";
      break;
    }
  }
  if (lines.length===2 && !lines[1].endsWith("…")) {
    const chars=Array.from(title);
    let best=Infinity;
    for(let i=1;i<chars.length;i++) {
      if (/\d/.test(chars[i-1]) && /\d/.test(chars[i])) continue;
      const a=chars.slice(0,i).join("").trimEnd(),b=chars.slice(i).join("").trimStart();
      const x=ctx.measureText(a).width,y=ctx.measureText(b).width;
      if (!a || !b || x>width || y>width) continue;
      const score=Math.abs(x-y)+(x<y?7:0);
      if (score<best) {best=score;lines[0]=a;lines[1]=b;}
    }
  }
  return lines;
}

function findPhotoPosition(screen, gap, w, h) {
  const {width,height} = state.canvasSize;
  if (w>width-6 || h>height-6) return null;
  const player = markerBounds[0];
  const touchesPlayer = screen.x>=player.x-gap && screen.x<=player.x+player.w+gap &&
    screen.y>=player.y-gap && screen.y<=player.y+player.h+gap;
  let top=screen.y-gap, bottom=screen.y+gap, left=screen.x-gap, right=screen.x+gap;
  if (touchesPlayer) {
    top=Math.min(top,player.y-8);
    bottom=Math.max(bottom,player.y+player.h+8);
    left=Math.min(left,player.x-8);
    right=Math.max(right,player.x+player.w+8);
  }
  // Off-centre placements keep the caption next to its pin even at a screen edge.
  for (const align of [.5,.15,.85]) {
    const x=clamp(screen.x-w*align,4,width-w-4);
    const y=clamp(screen.y-h*align,4,height-h-4);
    for (const [px,py] of [[x,top-h],[x,bottom],[right,y],[left-w,y]]) {
      const cx=Math.round(px), cy=Math.round(py);
      if (claimMarker(cx,cy,w,h)) return {x:cx,y:cy,w,h};
    }
  }
  return null;
}

function markerPhoto(ctx,screen,photos,title,selected,open,pinGap=0) {
  const {width,height}=state.canvasSize;
  if (screen.x<0 || screen.y<0 || screen.x>width || screen.y>height) return;
  const scale = isInsideBuildingView() ? 1 : state.view.scale;
  const photo = photos[0];
  const compact = !selected && scale<.34;
  const measured = photo && state.photoImageCache.get(photo.id)?.image;
  const ratio = isPhotoImageReady(measured) ? measured.naturalWidth/measured.naturalHeight :
    photo?.width && photo.height ? photo.width/photo.height : 4/3;
  const ideal = Math.round(clamp(72+scale*44,86,width<500 ? 118 : 160)) + (selected ? 24 : 0);
  const gap = Math.max(14,Math.ceil(pinGap));
  let box, lines, pictureHeight;
  ctx.save();
  ctx.font=selected ? 'bold 14px "Microsoft YaHei",sans-serif' : 'bold 13px "Microsoft YaHei",sans-serif';
  for (const maxW of compact ? [] : [ideal,Math.min(ideal,80)]) {
    const maxH = Math.min(Math.round(maxW*1.08),Math.floor(height*.36));
    pictureHeight = photo ? Math.round(Math.min((maxW-8)/ratio,maxH)) : 0;
    const captionWidth = Math.ceil(Math.min(ctx.measureText(title).width,maxW-14));
    const w = Math.min(maxW,Math.max(64,captionWidth+14,photo ? Math.round(pictureHeight*ratio)+8 : 0));
    lines = markerCaption(ctx,title,w-14);
    const h = pictureHeight + (lines.length===1 ? 27 : 43);
    box = findPhotoPosition(screen,gap,w,h);
    if (box || !photo) break;
  }
  if (!box) {
    if (!pinGap && photo && claimMarker(screen.x-14,screen.y-12,28,24)) {
      const x=screen.x-14,y=screen.y-12;
      rounded(ctx,x,y,28,24,6,"#fffaec");
      const image=getCachedPhotoImage(photo);
      if (!drawContainImage(ctx,image,x+3,y+3,22,18)) rounded(ctx,x+3,y+3,22,18,3,"#6a9c85");
      picks.push({x,y,w:28,h:24,title,open});
    }
    // The campus/room layer already drew a numbered pin here. Don't paint a second count.
    if (pinGap) {
      const r = Math.max(12,Math.min(20,pinGap-6));
      picks.push({x:screen.x-r,y:screen.y-r,w:r*2,h:r*2,title,open});
    }
    ctx.restore();
    return;
  }
  const {x,y,w,h}=box;
  picks.push({...box,title,open});
  if (pinGap) {
    const u=clamp(screen.x,x+8,x+w-8),v=clamp(screen.y,y+8,y+h-8);
    ctx.fillStyle=selected?"#155c50":"#fffaf0";
    ctx.beginPath();
    if (screen.y>y+h && screen.x>=x && screen.x<=x+w) {
      ctx.moveTo(u-6,y+h-1);ctx.lineTo(u,y+h+6);ctx.lineTo(u+6,y+h-1);
    } else if(screen.y<y && screen.x>=x && screen.x<=x+w) {
      ctx.moveTo(u-6,y+1);ctx.lineTo(u,y-6);ctx.lineTo(u+6,y+1);
    } else {
      const side=screen.x<x?-1:1,a=side===1?x+w:x;
      ctx.moveTo(a-side,v-5);ctx.lineTo(a+6*side,v);ctx.lineTo(a-side,v+5);
    }
    ctx.fill();
  }
  ctx.shadowColor="#173b3555";
  ctx.shadowBlur=8;
  ctx.shadowOffsetY=3;
  rounded(ctx,x,y,w,h,8,selected?"#155c50":"#fffaf0");
  ctx.shadowColor="transparent";
  if (photo) {
    const image=getCachedPhotoImage(photo);
    const photoWidth=Math.min(w-8,Math.max(1,Math.round(pictureHeight*ratio)));
    const photoX=x+(w-photoWidth)/2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(photoX,y+4,photoWidth,pictureHeight,4);
    ctx.clip();
    if (!drawContainImage(ctx,image,photoX,y+4,photoWidth,pictureHeight)) {
      rounded(ctx,photoX,y+4,photoWidth,pictureHeight,4,"#e2e7d8");
    }
    ctx.restore();
  }
  ctx.fillStyle=selected?"#fff9e9":"#154c42";
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  lines.forEach((line,i)=>ctx.fillText(line,x+w/2,y+pictureHeight+(photo?16:14)+16*i));
  ctx.restore();
}
function drawPhotoSpotMarkerCard(ctx,spot,screen,options={}) {
  const inside = isInsideBuildingView();
  const name = inside ? spot.name : getPhotoSpotDisplayName(spot);
  markerPhoto(ctx,screen,spot.photos,name,options.selected,()=>{
    if (!inside) return showSpot(spot);
    const go = () => setInteriorMoveTargetFromClick(interiorToScreen(spot),spot);
    if (spot.photos.length) openViewer(spot.photos,name,0,go);
    else go();
  },-options.yOffset);
}

function drawBuildingMarkerCard(ctx,region,screen,options={}) {
  const building = state.gameData.buildings[region.id];
  const title = getBuildingDisplayName(region,building);
  const anchor = screenToImage(screen.x,screen.y);
  const go = () => setMoveTargetFromClick(anchor,region);
  const gate=region.type==="gate" && campusBlueprint()===USTC_WORLD && !!campusWays();
  if(gate){
    const side=districtForSite(region.id)?.key==="central"?1:-1;
    screen={x:screen.x,y:screen.y+side*(24+state.view.scale*26)};
  }
  const owner=building?.photos.length?building:building?.rooms.find(room=>room.photos.length);
  if (owner) {
    markerPhoto(ctx,screen,owner.photos,title,options.nearby,()=>{
      const r=recordedPlaces().find(rec=>rec.entity===owner);
      if(!r)return;
      // The thumbnail may be borrowed from an indoor album. Walk back to
      // that exact room (or saved seat), not just the nearest building pin.
      openViewer(r.photos,recordCaption(r),0,owner===building?go:()=>returnToRecord(r));
    });
    return;
  }
  if(guidedPath?.length>330 && guidedPath.region?.id!==region.id)return;
  const recommended=guidedPath ? region.id===guidedPath.region?.id:region.id===state.journeyHintId;
  const visited=Boolean(building?.visitedAt || building?.rooms.length);
  if (!recommended && !options.nearby && state.view.scale<.35) return;
  if (campusBlueprint() && !gate && !recommended && !options.nearby && !visited &&
      state.view.scale<(state.canvasSize.width<630?.85:1.02) &&
      !/图书馆|图书教育中心A|食堂A|学生食堂$|综合馆|体育馆|广场|校史馆|运动场$|第一教学|第三教学楼 A|艺术会堂|活动中心|蜂巢山/.test(title))return;
  if (screen.x<0 || screen.x>state.canvasSize.width || screen.y<0 || screen.y>state.canvasSize.height) return;
  ctx.save();
  const symbol=recommended?"✦ ":visited?"✓ ":"";
  ctx.font='bold 13px "Microsoft YaHei",sans-serif';
  const lines=markerCaption(ctx,symbol+title,state.canvasSize.width<470?155:203);
  const w=Math.ceil(Math.max(...lines.map(l=>ctx.measureText(l).width)))+20;
  const h=lines.length===1?26:42;
  const x=clamp(screen.x-w/2,4,state.canvasSize.width-w-4),y=clamp(screen.y-h/2,4,state.canvasSize.height-h-4);
  const box=claimMarker(x,y,w,h) ? {x,y,w,h} :
    (recommended||options.nearby) && findPhotoPosition(screen,12,w,h);
  if (box) {
    const {x,y}=box;
    ctx.shadowColor="#132d3933";ctx.shadowBlur=6;ctx.shadowOffsetY=2;
    rounded(ctx,x,y,w,h,12,options.nearby?"#185c51":recommended?"#ffdf88":visited?"#e0f0d4":"#fffdf1f2");
    ctx.shadowColor="transparent";
    ctx.fillStyle=options.nearby?"#fffaf2":recommended?"#724118":"#204c3f";
    ctx.textAlign="center";ctx.textBaseline="middle";
    lines.forEach((line,i)=>ctx.fillText(line,x+w/2,y+14+i*16));
    picks.push({x,y,w,h,title,open:go});
  }
  ctx.restore();
}

function rounded(ctx,x,y,w,h,r,color) {
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,r);
  ctx.fill();
}

function studentScale(scale) {
  return isInsideBuildingView()?indoorFigureScale():clamp(.96+scale*.19,.96,1.45);
}
