// An original, offline campus. Positions are in ground units. Only the projected
// footprint is a collision area, so the street behind a facade stays walkable.
const pocketPlan = [
  ["图书馆",445,485,210,148,118,"clock"],
  ["理科楼",844,508,171,108,88,"glass"],
  ["学生食堂",879,875,188,98,54,"shop"],
  ["湖心亭",439,862,58,52,28,"garden"],
  ["学生公寓 A",60,480,200,83,102,"brick"],
  ["学生公寓 B",82,210,201,85,102,"brick"],
  ["艺术中心",124,920,171,97,58,"glass"],
  ["南区宿舍",133,1240,170,98,82,"brick"],
  ["游泳馆",501,1263,140,125,54,"glass"],
  ["校史馆",492,151,173,99,63,"brick"],
  ["音乐楼",831,106,221,121,76,"shop"],
  ["东区宿舍",1204,109,193,79,96,"brick"],
  ["实验楼",1220,480,149,156,121,"glass"],
  ["综合楼",855,1255,159,86,78,"brick"]
];
function projectCampus(u,v,z=0) {
  return {x:1440+(u-v)*.9,y:253+(u+v)*.49-z};
}
function groundRing(u,v,w,h) {
  return [[u,v],[u+w,v],[u+w,v+h],[u,v+h]].map(p=>projectCampus(...p));
}
function pocketModel() {
  const canvas=document.createElement("canvas");
  canvas.width=2880;canvas.height=1810;
  const ctx=canvas.getContext("2d");
  const editData=createEmptyEditData();
  let seed=149;
  const random=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const props=[];
  const project=projectCampus;
  const poly=(pts,color)=>{
    ctx.beginPath();
    pts.forEach(([u,v,z],i)=>{const p=project(u,v,z);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
  };
  const floor=(u,v,w,h,color,z=0)=>poly([[u,v,z],[u+w,v,z],[u+w,v+h,z],[u,v+h,z]],color);
  const oval=(x,y,w,h,color)=>{
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  };
  const box=(u,v,w,h,z,top,front,side,base=0)=>{
    const a=u+w,b=v+h,t=base+z;
    poly([[u,b,base],[a,b,base],[a,b,t],[u,b,t]],front);
    poly([[a,v,base],[a,b,base],[a,b,t],[a,v,t]],side);
    floor(u,v,w,h,top,t);
  };
  function region(name,u,v,w,h,type="building") {
    const points=groundRing(u,v,w,h);
    editData.structureRegions.push({id:"pocket-"+u+"-"+v,name,type,walkable:type==="field",visible:true,
      areas:[{kind:"polygon",points}],color:TYPE_STYLES[type].line});
  }
  function tree(u,v,scale=1,foliage=null) {
    const {x,y}=project(u,v);
    const colors=foliage || (random()<.13?["#a76535","#db8b37","#f6b947","#ffda6c"]:
      random()<.5?["#32684e","#4e905e","#76af54","#b3d666"]:["#33634b","#468966","#70ac72","#9aca78"]);
    const s=scale*(.7+random()*.55);
    oval(x+9*s,y+5*s,22*s,8*s,"#24574138");
    props.push({depth:u+v,paint(){
      ctx.save();ctx.translate(x,y);ctx.scale(s,s);
      rounded(ctx,-3,-29,6,30,3,"#8e5b36");
      rounded(ctx,-3,-21,2,21,1,"#c28552");
      oval(0,-30,20,19,colors[0]);
      oval(-9,-32,14,14,colors[1]);oval(9,-31,13,16,colors[1]);
      oval(-4,-41,16,17,colors[2]);
      oval(-9,-45,11,10,colors[3]);
      oval(8,-40,10,11,colors[2]);oval(-15,-31,6,5,colors[2]);
      oval(-11,-49,5,3,"#ffffb64d");oval(-3,-43,3,2,"#ffffb65c");
      ctx.restore();
    }});
  }
  function lamppost(u,v) {
    props.push({depth:u+v,paint(){
      const {x,y}=project(u,v);
      oval(x,y,6,3,"#3d4f47");
      rounded(ctx,x-1.7,y-33,3.4,33,1,"#2f5553");
      rounded(ctx,x-5,y-40,10,11,2,"#335d55");
      rounded(ctx,x-3,y-38,6,7,1,"#fff3ab");
      rounded(ctx,x-6,y-42,12,3,1,"#2b4647");
      oval(x,y-43,3,2,"#496c5b");
    }});
  }
  function house([name,u,v,w,h,H,kind]) {
    const a=u+w,b=v+h;
    const glass=kind==="glass", clock=kind==="clock";
    const ivory=kind==="jade" || kind==="arches";
    const front=glass?"#f4e9c8":ivory?"#f3dac0":kind==="minnan"?"#df8859":clock?"#de8254":"#e19a69";
    const side=glass?"#a7b8ae":ivory?"#ad9279":"#ab6047";
    floor(u-18,v-18,w+36,h+36,"#e9dbc1");
    floor(u+w*.38,b+3,w*.24,Math.ceil(b/375)*375-b-28,"#efdbb0");
    poly([[u,b],[a,b],[a,v],[a+H*.62,v+H*.12],[a+H*.62,b+H*.2],[u+H*.42,b+H*.2]],"#344f4f44");
    region(name,u,v,w,h);
    props.push({depth:a+b, paint(){
      box(u-4,v-4,w+8,h+8,7,"#ead8ba","#ac8368","#83735e");
      box(u,v,w,h,H, "#d6c195",front,side,6);
      const layers=Math.max(1,Math.round(H/22)),step=H/layers;
      for(let n=0;n<layers;n++) {
        const z=7+step*n;
        for(let j=6;j+10<w;j+=18){
          if (!n && Math.abs(j-w/2)<24) continue;
          const tint=(n+j)%5===0?"#ffc673":glass?"#6aafb9":"#578897";
          box(u+j,b,13,1,step*.58,"#eee2bc",tint,"#956247",z+4);
          box(u+j,b+1,13,1,2.5,"#5d7d86","#365b6c","#705b44",z+4+step*.5);
          box(u+j+6,b+1,1.4,1,step*.55,"#f7e6c7","#f5d9b3","#ad7656",z+4);
          box(u+j-1,b+1,15,2,1.5,"#fff2d1","#f5d9b3","#945744",z+2.6);
        }
        for(let j=5;j+10<h;j+=18) {
          box(a,v+j,1,11,step*.58,"#59898a","#9c7965",glass?"#46798a":"#385865",z+4);
          box(a+1,v+j+5,1,1.3,step*.58,"#506067","#aab5a4","#7b9595",z+4);
        }
        if (glass || n===0) box(u-2,v-2,w+4,h+4,2.6,"#ffedca","#ffe5b4","#b3ac95",z+step-2);
      }
      box(u-5,v-5,w+10,h+10,6,"#fff1c9","#f0d9aa","#bab495",H+6);
      box(u,v,w,h,4,"#cca885","#fff0d2","#c7b99c",H+12);
      floor(u+4,v+4,w-8,h-8,"#e8d6b6",H+16);
      if (glass) {
        for(let k=12;k<w-35;k+=31) for(let j=10;j<h-30;j+=27) {
          box(u+k,v+j,26,21,3,"#698f9a","#617376","#516177",H+16);
          floor(u+k+12,v+j,1,21,"#bfcecb",H+19);
        }
      } else if (!["jade","minnan","auditorium","arches"].includes(kind)) {
        box(u+15,v+12,30,24,10,"#ffebbd","#e3c599","#957563",H+16);
        box(a-40,v+10,22,16,7,"#f3eee1","#a8bfc1","#77928e",H+16);
        for(let j=0;j<3;j++)floor(a-36+j*5,v+12,2,10,"#98a19a",H+23);
      }
      const mid=u+w*.5;
      if(clock) {
        box(mid-24,b-43,48,48,H+32,"#eab97c","#c9673f","#974835");
        box(mid-28,b-47,56,56,6,"#ffefc4","#fad9a0","#c4ab87",H+32);
        poly([[mid-30,b+9,H+38],[mid+30,b+9,H+38],[mid,b-20,H+72]],"#37796e");
        poly([[mid+30,b+9,H+38],[mid+30,b-49,H+38],[mid,b-20,H+72]],"#285557");
        const p=project(mid,b+6,H+8);
        ctx.save();ctx.translate(p.x,p.y);ctx.transform(.9,.49,0,1,0,0);
        oval(0,0,18,18,"#814730");oval(0,0,15,15,"#fff2ca");
        ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(0,0);ctx.lineTo(8,1);ctx.strokeStyle="#305351";ctx.lineWidth=2.6;ctx.stroke();ctx.restore();
        for(let j of [-21,16])box(mid+j,b+5,5,3,H-10,"#fbe5c1","#fff0cc","#c6af88");
      }
      box(mid-16,b,32,8,27,"#46777c","#315665","#39545c");
      box(mid-1,b+8,2,1,27,"#ffe9ac","#d4c198","#dabb8a");
      for(let i=0;i<3;i++)box(mid-23+i*2,b+8,46-i*4,15-i*5,2.5,"#fbf0d6","#baa990","#907f6a",i*2.5);
      for(let j of [-24,20])box(mid+j,b+11,4,4,29,"#f5e7ca","#fff6d6","#c1ae82");
      box(mid-27,b+1,54,18,4,"#f9ebca","#fff7e4","#9c9b82",28);
      if(kind==="shop") for(let j=0;j<9;j++)box(mid-27+j*6,b+3,6,16,6,j%2?"#fff8ca":"#de6041",j%2?"#fff2b1":"#b64b35","#924533",27);
    }});
  }
  {
    floor(0,0,1500,1500,"#a7cc74");
    for(let i=0;i<14500;i++){
      const {x,y}=project(random()*1500,random()*1500);
      oval(x,y,1+random()*4,1+random()*1.5,random()<.5?"#487f431c":"#efffa33b");
    }
    for (let axis=0; axis<2; axis++) {
      const band=(u,v,w,h,c)=>axis?floor(v,u,h,w,c):floor(u,v,w,h,c);
      for(const line of [375,750,1125]) {
        band(line-43,0,86,1500,"#f5dfb4");
        band(line-32,0,64,1500,"#ffeecd");
        band(line-28,0,56,1500,"#86979a");
      }
    }
    for(const i of [375,750,1125])for(const j of [375,750,1125]){
      floor(i-27,j-27,54,54,"#85969b");
      for (let d=-22;d<24;d+=8)for(const edge of [-45,32]){
        floor(i+d,j+edge,5,13,"#fff6db");floor(i+edge,j+d,13,5,"#fff6db");
      }
      for(const s of [-1,1])for(const t of [-1,1]) {
        if (i===750 && j===750 && s===t) continue;
        if (i===1125 && j===1125 && s>0) continue;
        lamppost(i+s*45,j+t*45);
      }
    }
    for(let j=0;j<4;j++)for(let i=0;i<4;i++) {
      for(let t=75;t<=301;t+=47) {
        if (i!==3 || j!==3) tree(375*i+t,j*375+55,.9);
        tree(375*i+315,j*375+t,.88);
        if ((i!==3 || j!==2) && t!==169 && t!==216)tree(375*i+t,j*375+310,.7);
      }
    }
    floor(1171,1064,328,122,"#a7cc74");
    // Running track, lanes and a fenced green pitch.
    ctx.save();
    const origin=project(1125,750);
    ctx.transform(.9,.49,-.9,.49,origin.x,origin.y);
    rounded(ctx,77,72,222,612,106,"#f6e1aa");
    rounded(ctx,82,77,212,602,102,"#cd7054");
    for(let i=0;i<5;i++){
      ctx.strokeStyle="#f9c69b";ctx.lineWidth=1.2;ctx.beginPath();
      ctx.roundRect(86+i*7,81+i*7,204-i*14,594-i*14,102-i*7);ctx.stroke();
    }
    rounded(ctx,119,114,138,528,68,"#70ac6b");
    ctx.fillStyle="#79b672";
    for(let j=0;j<7;j++)ctx.fillRect(119,194+j*54,138,27);
    ctx.strokeStyle="#fffbd7";ctx.lineWidth=2;ctx.strokeRect(124,189,128,378);ctx.strokeRect(124,378,128,0);
    ctx.beginPath();ctx.arc(188,378,26,0,Math.PI*2);ctx.stroke();
    ctx.strokeRect(154,189,68,41);ctx.strokeRect(154,526,68,41);ctx.restore();
    region("操场",1210,831,206,590,"field");
    floor(452,843,238,214,"#eddda4");
    floor(460,851,222,198,"#4a9fa1");
    floor(464,855,214,190,"#64beb3");
    region("湖",460,851,222,198,"water");
    for(let i=0;i<85;i++) {
      const p=project(477+random()*182,868+random()*168);
      oval(p.x,p.y,random()*8+1,1,"#c8fcea99");
    }
    for(let i=0;i<6;i++) {
      const p=project(615+i*5,928+i*10);
      oval(p.x,p.y,7,3,"#629250");if(i%2)oval(p.x,p.y-2,3,2,"#ffbfba");
    }
  }
  for (const plan of pocketPlan) house(plan);
  props.sort((a,b)=>a.depth-b.depth).forEach(p=>p.paint());
  const gameData=createEmptyGameData();
  Object.assign(gameData.player,project(745,770));
  return {canvas,gameData,editData};
}
function bindPocketCampus() {
  // Previous school IDs are resumed from local data only.
  byId("storyList").onclick=async e=>{
    const zone=e.target.closest("[data-start]")?.dataset.start;
    if(zone){
      await enterGameMap(USTC_WORLD);
      if(!state.homeOpen && getSelectedSchool()?.officialId===USTC_WORLD.id)
        shuttleTo(CAMPUS_PLANS.find(d=>d.key===zone));
      return;
    }
    const entry=STORY_CAMPUSES.find(c=>c.id===e.target.closest("[data-story]")?.dataset.story);
    if (entry) void enterGameMap(entry);
  };
}

async function enterGameMap(c=null) {
  if (!state.db || state.pocketLoading || state.loadingSchool) return;
  const id=c?.id || "pocket-v1",name=c?.name || "袖珍校园";
  const previous=state.schools.find(s=>s.officialId===id);
  if (previous) return enterSchool(previous.id);
  state.pocketLoading=true;
  updateHomeDownload();
  const note=byId("storyNote");
  note.textContent="正在铺开"+name+"…";
  try {
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(c?.key)await readyLandscape();
    const {canvas,gameData,editData}=c?.key ? buildSurveyCampus(c) : pocketModel();
    if(c?.key)gameData.player.look=firstOutfit.look;
    const blob=await canvasToBlob(canvas,"image/webp",.93);
    const mapImage=await blobToResourceRecord(blob,id+(blob.type==="image/webp"?".webp":".png"));
    const data={
      kind:"campus-memoir-school-package",version:1,
      school:{name,artEdition:c?.key?CAMPUS_ART_EDITION:0,mapImageName:mapImage.name,structureName:name+" · 街区",mapMeta:{width:canvas.width,height:canvas.height}},
      mapImage, editData, gameData
    };
    await importSchoolPackageFile(null,{parsedData:data,officialId:id});
    note.textContent="选一处出发，随时都能回来。";
  } catch(error) {
    note.textContent="校园载入失败，"+describeLibraryError(error);
  } finally {
    state.pocketLoading=false;
    updateHomeDownload();
  }
}

// Repaint the foreground silhouette clipped from our own map over a walker
// behind the building. The player stays faintly visible for navigation.
function pocketOcclusion(ctx) {
  if (campusBlueprint()) return occludeBehindBuildings(ctx);
  const p=state.gameData.player;
  const a = (p.y-253)/.49;
  const b = (p.x-1440)/.9;
  for (const [,u,v,w,h,H] of pocketPlan) {
    if ((a+b)/2>u+w || (a-b)/2>v+h) continue;
    const base=groundRing(u,v,w,h);
    const roof=base.map(t=>({x:t.x,y:t.y-H-15}));
    const shape=[roof[0],roof[1],base[1],base[2],base[3],roof[3]];
    const s=state.view.scale;
    if (!pointInPolygon(p,shape) && !pointInPolygon({x:p.x,y:p.y-35/s},shape)) continue;
    const screen=imageToScreen(p);
    const x=Math.max(0,p.x-42/s),y=Math.max(0,p.y-95/s);
    ctx.save();
    ctx.beginPath();
    shape.forEach((t,i)=>{
      const pos=imageToScreen(t);
      if (!i) ctx.moveTo(pos.x,pos.y);else ctx.lineTo(pos.x,pos.y);
    });
    ctx.closePath();ctx.clip();ctx.globalAlpha=.66;
    ctx.drawImage(state.mapImage,x,y,84/s,104/s,screen.x-42,screen.y-95,84,104);
    ctx.restore();
  }
}
