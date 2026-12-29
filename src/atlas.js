// North is up. A short front wall gives the roof a readable street entrance.
const CAMPUS_DEPTH=.90;
const CAMPUS_PLANS=[
  {key:"gaoxin",area:"高新校区",tag:"永怀湖",theme:"lake",scale:2.75,spawn:[406,354],
    first:"图书教育中心A区",intro:"从永怀湖畔出发，沿着连廊去图书教育中心。",mark:"湖畔新章",art:0,seed:54,
    bridges:[[[283,329],[355,293]],[[272,175],[352,175]]],extras:[]},
  {key:"east",area:"东校区",tag:"眼镜湖",theme:"ginkgo",scale:2.36,spawn:[263,389],
    first:"东区图书馆",intro:"穿过郭沫若广场，看看图书馆旁的银杏。",mark:"银杏书页",art:1,seed:203,
    extras:[["郭沫若广场",295,337,134,91,"plaza"],["东区西门",151,375,19,21,"gate"]]},
  {key:"west",area:"西校区",tag:"也西湖",theme:"reed",scale:2.65,spawn:[488,282],
    first:"西区图书馆",intro:"沿也西湖走到路口，图书馆和三教一东一西。",mark:"也西湖畔",art:2,seed:117,
    bridges:[[[258,450],[258,549]],[[374,521],[375,631]]],extras:[["严济慈广场",357,331,87,62,"plaza"]]},
  {key:"central",area:"中校区",tag:"综合馆",theme:"track",scale:3.5,spawn:[275,308],
    first:"中区综合馆",intro:"沿着场馆旁的小路走一段，去综合馆听听今天的故事。",mark:"场边来信",art:3,seed:67,
    extras:[["训练馆",219,380,56,74,"gym"],["中区综合馆",288,380,76,81,"gym"],["游泳馆",291,330,72,44,"swim"],
      ["中区东门",568,316,18,18,"gate"]]},
  {key:"jimei",area:"集美校区",tag:"三鉴湖",theme:"egret",scale:1.96,spawn:[471,551],
    first:"图书馆",intro:"从图文信息广场出发。图书馆在前面，身后就是三鉴湖。",mark:"三鉴湖风",art:4,seed:421,
    extras:[["图文信息广场",503,538,52,53,"plaza"],["蜂巢山",509,368,105,60,"garden"]]}
].map(c=>{
  const title=c.key==="jimei"?"厦门理工学院":"中国科学技术大学";
  return {...c,title,id:"campus-"+c.key+"-v4",name:title+" · "+c.area};
});
const terrainCache=new Map();
const CAMPUS_ART_EDITION=2;
const landscapeArt=new Image();
const streetArt=new Image();
if(location.protocol!=="file:"){
  landscapeArt.onload=()=>{climateScene=null;if(typeof state!=="undefined"&&state.mapImage)queueDraw();};
  streetArt.onload=landscapeArt.onload;
  landscapeArt.src="./assets/campus-garden.webp";
  streetArt.src="./assets/venue-objects.webp";
}
async function readyLandscape(){
  await Promise.all([landscapeArt,streetArt].filter(img=>img.src).map(img=>img.decode().catch(()=>{})));
}
let climateScene=null;

function campusBlueprint(school=getSelectedSchool()) {
  if(!school || school.editedBase)return null;
  const id=school.officialId||school.layoutKey;
  const campus=id===USTC_WORLD.id ? USTC_WORLD : CAMPUS_PLANS.find(c=>c.id===id);
  if(!campus)return null;
  const {width,height}=school.mapMeta || {};
  const plan=campusFootprints(campus);
  if(width && height && (width!==plan.width || height!==plan.height))return null;
  return campus;
}

function campusFootprints(c) {
  const key=c.key+"/"+c.scale;
  if (terrainCache.has(key))return terrainCache.get(key);
  if(c===USTC_WORLD) {
    const layout=makeUnitedCampus(c);
    terrainCache.set(key,layout);
    return layout;
  }
  const raw=CAMPUS_GEOMETRY[c.key];
  const factor=c.scale;
  const dim=p=>p.reduce((r,[x,y])=>[Math.min(r[0],x),Math.min(r[1],y),Math.max(r[2],x),Math.max(r[3],y)],[Infinity,Infinity,-Infinity,-Infinity]);
  const project=([x,y])=>[factor*x,factor*y*CAMPUS_DEPTH];
  const [x0,y0,x1,y1]=dim(raw.border.map(project));
  const width=Math.ceil(x1-x0+116),height=Math.ceil(y1-y0+228);
  const point=uv=>{const [x,y]=project(uv);return {x:x-x0+58,y:y-y0+163};};
  const poly=p=>p.map(point);
  const box=pts=>{const [x,y,a,b]=dim(pts.map(p=>[p.x,p.y]));return {x,y,w:a-x,h:b-y};};
  const border=poly(raw.border);
  const roads=raw.roads.map(([type,p,bridge])=>({type,p:poly(p),bridge}));
  const bridges=roads.filter(r=>r.bridge).map(r=>r.p).concat((c.bridges||[]).map(poly));
  const blocks=[],waters=[],courts=[],yards=[],regions=[];
  const region=(id,name,p,type,walkable=false)=>{
    regions.push({id:"site-"+c.key+"-"+id,name,areas:[{kind:"polygon",points:p}],type,visible:true,walkable,color:TYPE_STYLES[type].line});
  };
  function house(id,name,p,kind) {
    const bbox=box(p);
    const floor=kind || (
      /图书|书库/.test(name)?"library":/学科|实验|学院|信智|中心楼|工程|大楼|精工园|物理|科研/.test(name)?"lab":
      /公寓|宿舍|知行苑|博学苑/.test(name)?"dorm":/体育馆|运动|球馆|气膜馆/.test(name)?"gym":
      /食堂|餐厅|美食|USTC/.test(name)?"canteen":/礼堂|艺术|报告厅|校史馆|会堂/.test(name)?"hall":
      /教学|教楼|明理园/.test(name)?"teaching":"general");
    const level={library:4,lab:5,dorm:4,gym:2,canteen:2,hall:3,teaching:4,general:name?3:2,swim:2,gate:1}[floor];
    const storeys=kind==="gate"?1:floor==="library"&&c.key==="gaoxin"&&name.endsWith("A区")?3:
      Math.min(2,Math.max(1,level-1-(bbox.w<81?1:0)));
    const roof=(storeys===1?20:storeys===2?33:47)+(floor==="library"?4:0);
    const feature={id,name,kind:floor,p,box:bbox,roof,storeys,z:bbox.y+bbox.h};
    blocks.push(feature);
    if (floor==="gate")region(id,name,p,"gate",true);
    else region(id,name,p,name?"building":"wall");
  }
  for(const [id,name,pts] of raw.blocks) house(id,name,poly(pts));
  for(const [i,[name,pts]] of raw.waters.entries()) {
    const p=poly(pts);
    waters.push({name,p,box:box(p)});
    region("water-"+i,name || "水面",p,"water");
  }
  for(const [i,p] of bridges.entries()){
    regions.push({id:"cross-"+c.key+"-"+i,name:"步桥",type:"road",walkable:true,visible:true,
      areas:[{kind:"line",points:p,width:18}],color:TYPE_STYLES.road.line});
  }
  const names=new Map();
  for(const [id,label,pts] of raw.courts) {
    const p=poly(pts);
    courts.push({name:label,pts,p,box:box(p)});
    if(label==="跑道")continue;
    let title=label;
    if(label==="足球场") title=c.key==="jimei"?(pts[0][1]<400?"旧体育场":"新体育场"):"运动场";
    const count=(names.get(title)||0)+1;
    names.set(title,count);
    region(id,count===1?title:title+" "+count,p,"field",true);
  }
  for(const [,p] of raw.yards)yards.push({p:poly(p)});
  for(const [i,[name,u,v,w,h,kind]] of c.extras.entries()){
    const p=poly([[u,v],[u+w,v],[u+w,v+h],[u,v+h]]);
    if (kind==="plaza"||kind==="garden"){
      if(kind==="plaza")yards.push({p});
      region("garden-"+i,name,p,"green",true);
    } else house("extra-"+i,name,p,kind);
  }
  const layout={c,point,border,width,height,roads,bridges,blocks,waters,courts,yards,regions};
  terrainCache.set(key,layout);
  return layout;
}

function traceShape(ctx,p,dy=0,close=true) {
  ctx.beginPath();
  p.forEach((q,i)=>{if(i)ctx.lineTo(q.x,q.y+dy);else ctx.moveTo(q.x,q.y+dy);});
  if (close)ctx.closePath();
}
function campusRaster(c,season="autumn",hour="day"){
  if(c===USTC_WORLD)return drawUnitedCampus(c,season,hour);
  const layout=campusFootprints(c);
  const {width,height,border,point,blocks,waters,courts,roads,yards,bridges}=layout;
  const canvas=document.createElement("canvas");
  canvas.width=width;canvas.height=height;
  const g=canvas.getContext("2d");
  const ground=({
    gaoxin:{spring:"#a9d582",summer:"#8dcb79",autumn:"#aacc7a",winter:"#b6cdbe"},
    east:{spring:"#b3cd7f",summer:"#86b467",autumn:"#bdc477",winter:"#c7cfad"},
    jimei:{spring:"#97ca7c",summer:"#87c783",autumn:"#a4c76d",winter:"#91b690"}
  }[c.key] || {spring:"#adcf7c",summer:"#8fbe6c",autumn:"#b6c975",winter:"#c7d4be"})[season];
  const treePalette={
    spring:[["#855c56","#d07681","#f4a6b0","#ffd3ce"],["#548249","#749e49","#a7c960","#d6de81"]],
    summer:[["#2b6147","#3d8a55","#6daf5e","#aed26f"],["#265a50","#458960","#6db471","#9ed58a"]],
    autumn:[["#925025","#d8792e","#eda332","#ffd967"],["#835332","#b45230","#e27436","#f99c46"]],
    winter:[["#647d74","#6b917c","#bbd5c8","#fffaeb"],["#605947","#a79a73","#e1dec4","#fefdf3"]]
  }[season];
  const evergreen=["#305e49","#43816a","#6fa75b","#aad068"];
  let seed=c.seed;
  const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const shape=(p,fill,dy=0)=>{traceShape(g,p,dy);g.fillStyle=fill;g.fill();};
  const line=(p,color,size=1,close=false,dy=0)=>{
    traceShape(g,p,dy,close);g.lineWidth=size;g.strokeStyle=color;g.stroke();
  };
  const oval=(x,y,w,h,color)=>{g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fillStyle=color;g.fill();};
  const rect=(x,y,w,h,col,r=0)=>rounded(g,x,y,w,h,r,col);
  g.lineJoin=g.lineCap="round";
  const layer=[],lights=[];
  const classic=c.key==="east",modern=c.key==="gaoxin",south=c.key==="jimei";
  const sprite=(id,x,y,h)=>figureFrame(g,landscapeArt,4,4,id%4,Math.floor(id/4),x,y,h);
  const lush=landscapeArt.naturalWidth>0;
  shape(border,"#648261",13);shape(border,"#799763",8);shape(border,ground);
  g.save();
  traceShape(g,border);g.clip();
  const dots=Math.round(width*height/500);
  for(let i=0;i<dots;i++)oval(rnd()*width,rnd()*height,1+rnd()*5,.8+rnd()*1.6,rnd()<.5?"#5e812c28":"#fffcb136");
  for(const {p} of yards) {
    shape(p,c.key==="gaoxin"?"#e3e3ce":"#f3e2bf");line(p,"#daba94",3,true);
    g.save();traceShape(g,p);g.clip();
    const xs=p.map(v=>v.x),ys=p.map(v=>v.y);
    for(let x=Math.min(...xs);x<Math.max(...xs);x+=23)line([{x,y:Math.min(...ys)},{x,y:Math.max(...ys)}],"#8c7e612b",1);
    for(let y=Math.min(...ys);y<Math.max(...ys);y+=19)line([{x:Math.min(...xs),y},{x:Math.max(...xs),y}],"#8c7e612b",1);
    g.restore();
  }
  for(const {p,box:b} of waters) {
    line(p,"#85a964",19,true);line(p,"#f6dda4",10,true);line(p,"#568d80",4,true);
    const water=g.createLinearGradient(0,b.y,0,b.y+b.h);
    water.addColorStop(0,season==="winter"?"#82bfc6":"#54a9ae");water.addColorStop(1,season==="winter"?"#c4e1d6":"#75c7b4");
    shape(p,water);g.save();traceShape(g,p);g.clip();
    const rows=Math.min(2100,Math.round(b.w*b.h/420));
    for(let j=0;j<rows;j++)oval(b.x+rnd()*b.w,b.y+rnd()*b.h,1+rnd()*8,.45+rnd(),"#ddfff198");
    for(let j=0;j<Math.min(28,p.length);j++){
      const q=p[Math.floor(rnd()*p.length)];
      for (let k=0;k<3;k++){
        const x=q.x+rnd()*35-18,y=q.y+rnd()*23-11;
        oval(x,y,6,3.8,k%2?"#639e56":"#8cbd67");
        if(k===1) {oval(x,y-2,3.5,2,"#ffd4b6");oval(x,y-3,1.5,2,"#ff8774");}
      }
    }
    g.restore();
  }
  const widths=[5,8,15,24];
  for(let type=0;type<=3;type++) {
    const band=roads.filter(r=>r.type===type && !r.bridge);
    for (const margin of [4,1,0])for(const r of band){
      const shade=type<2?(modern?"#ede4d2":"#ecd3a6"):type===2?(modern?"#9facad":classic?"#afa290":"#a1a89e"):(modern?"#7b929f":classic?"#8e8d82":"#869899");
      line(r.p,margin===4?"#d5b788":margin===1?"#fff0cd":shade,widths[type]+margin*2);
    }
    if(type===3)for(const r of band) {g.setLineDash([13,17]);line(r.p,"#fff3c394",1.65);g.setLineDash([]);}
  }
  for (const p of bridges) {
    const modern=c.key==="gaoxin";
    line(p,modern?"#446074":"#926a48",20);line(p,modern?"#fdfbdf":"#f6cc92",17);line(p,modern?"#aecbd2":"#c7996e",12);
    g.setLineDash([3,2]);line(p,modern?"#e3eee7":"#ffdda0",11);g.setLineDash([]);
  }
  const trackList=courts.filter(q=>q.name==="跑道");
  for (const court of [...trackList,...courts.filter(q=>q.name!=="跑道")]){
    const {name,p,pts,box:b}=court;
    const rugby=name==="足球场";
    if(name==="跑道"){
      line(p,"#f8d39b",6,true);shape(p,"#d57953");
      for (let a=.96;a>.72;a-=.06)line(p.map(q=>({x:b.x+b.w/2+(q.x-b.x-b.w/2)*a,y:b.y+b.h/2+(q.y-b.y-b.h/2)*a})),"#f6ae7c",1.25,true);
      continue;
    }
    const green=rugby || name==="网球场";
    if(rugby && !trackList.length){
      const [u,v,x,y]=[Math.min(...pts.map(t=>t[0])),Math.min(...pts.map(t=>t[1])),Math.max(...pts.map(t=>t[0])),Math.max(...pts.map(t=>t[1]))];
      const q=point([u,v]),s=c.scale;
      g.save();g.transform(s,0,0,s*CAMPUS_DEPTH,q.x,q.y);
      rect(-12,-22,x-u+24,y-v+44,"#d6704c",34);
      for(let i=0;i<4;i++){g.strokeStyle="#ffd7a0";g.lineWidth=.7;g.beginPath();g.roundRect(-10+i*2,-20+i*2,x-u+20-i*4,y-v+40-i*4,32-i*2);g.stroke();}
      g.restore();
    }
    if(paintMapCourt(g,court)){
      line(p,"#fff2ce",1.6,true);
      continue;
    }
    shape(p,green?"#74b56b":"#d78057");line(p,"#fff5d7",1.8,true);
    g.save();traceShape(g,p);g.clip();
    const z=b.w/5;
    for(let i=0;i<5;i++){const x=b.x+i*z;line([{x,y:b.y},{x,y:b.y+b.h}],"#ffffff14",z*.55);}
    const center={x:b.x+b.w/2,y:b.y+b.h/2};
    g.beginPath();g.ellipse(center.x,center.y,Math.min(b.w,b.h)*.14,Math.min(b.w,b.h)*.08,0,0,Math.PI*2);
    g.strokeStyle="#fff6d7";g.lineWidth=1.7;g.stroke();
    line(b.w>b.h?[{x:center.x,y:b.y},{x:center.x,y:b.y+b.h}]:[{x:b.x,y:center.y},{x:b.x+b.w,y:center.y}],"#fff5d7",1.6);g.restore();
  }
  // Vegetation stays off paths and away from the actual footprints.
  const spacing=16;
  const occ=document.createElement("canvas");
  occ.width=Math.ceil(width/4);occ.height=Math.ceil(height/4);
  const test=occ.getContext("2d",{willReadFrequently:true});
  test.scale(.25,.25);test.fillStyle="#000";test.strokeStyle="#000";
  traceShape(test,border);test.fill();
  test.globalCompositeOperation="destination-out";
  for (const q of [...blocks,...courts,...waters,...yards]) {
    test.lineWidth=21;traceShape(test,q.p);test.fill();test.stroke();
  }
  for (const road of roads){test.lineWidth=widths[road.type]+10;traceShape(test,road.p,0,false);test.stroke();}
  const mask=test.getImageData(0,0,occ.width,occ.height).data;
  const free=(x,y)=>mask[(Math.floor(y/4)*occ.width+Math.floor(x/4))*4+3]===255;
  const pathObjects=new Set();
  const stopPoint=point(c.spawn);
  function tree(x,y,s,route=false){
    const key=Math.round(x/spacing)+":"+Math.round(y/spacing);
    if(pathObjects.has(key)||!free(x,y))return;
    pathObjects.add(key);
    const choice=rnd(),tint=rnd();
    const tones=choice<(route ? .87 : .61)?treePalette[tint<.74?0:1]:evergreen;
    const shapeIndex=rnd();
    if(Math.hypot(x-stopPoint.x,(y-stopPoint.y)*.86)<44)return;
    oval(x+9*s,y+4*s,20*s,7*s,"#2d58452f");
    if(lush){
      const seasonalId={
        spring:tint<.57?4:1,summer:tint<.66?0:1,autumn:tint<.68?5:6,winter:tint<.53?8:9
      }[season];
      const id=south && choice<.45?10:south&&season==="winter"?0:
        !route && choice>.81?(shapeIndex<.45?11:3):choice<(classic?.51:modern?.38:.45)?seasonalId:
        modern && (x<width*.45 && x>width*.29) && tint<.6?7:shapeIndex>.84?2:tint<.5?0:1;
      const height=(id===11||id===3?32:classic?66:modern?48:54)*s;
      layer.push({z:y,x,paint:()=>sprite(id,x,y+3,height)});
      return;
    }
    layer.push({z:y,x,paint(){
      g.save();g.translate(x,y);g.scale(s,s);
      rect(-3.5,-29,7,31,"#795337",2);rect(-3.5,-24,3,24,"#b67a48",1.5);
      if (c.key==="jimei" && shapeIndex<.34) {
        rect(-2,-43,4,40,"#9e754f",1);
        for(let f=0;f<7;f++) {
          const d=f/7*Math.PI*2;
          g.save();g.translate(0,-42);g.rotate(d);
          oval(11,0,13,4,f%2?"#31765a":"#407f43");oval(10,-1,12,3,f%2?"#66ab56":"#81b656");
          g.restore();
        }
      } else {
        oval(0,-26,18,16,tones[0]);oval(-8,-30,13,14,tones[1]);oval(8,-30,13,15,tones[1]);
        oval(-2,-37,16,15,tones[2]);oval(-7,-40,11,10,tones[3]);
        oval(6,-43,6,4,"#ffefbc6e");oval(-14,-27,4,3,"#ffefc256");
      }
      g.restore();
    }});
  }
  for (let i=0;i<dots*.087;i++)tree(15+rnd()*(width-30),105+rnd()*(height-120),.64+rnd()*.5);
  for(const r of roads) {
    if (r.type<2)continue;
    let d=24;
    for(let i=1;i<r.p.length;i++){
      const p=r.p[i-1],q=r.p[i],dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
      if (!len) continue;
      while(d<len) {
        for(const side of [-1,1]){
          const norm=side*(widths[r.type]/2+10);
          const x=p.x+(d*dx-dy*norm)/len,y=p.y+(d*dy+dx*norm)/len;
          const roll=rnd();
          if(roll<(classic?.65:.46))tree(x,y,.64+rnd()*.36,true);
          else if(roll<.58 && free(x,y)){
            lights.push({x,y:y-24});
            layer.push({z:y,x,paint(){
              if(lush){sprite(13,x,y,modern?39:33);return;}
              oval(x,y,5,2,"#3a6646");rect(x-1.5,y-27,3,28,"#395953",1);
              rect(x-5,y-32,10,10,"#2a5554",2);rect(x-3.5,y-31,7,7,"#fff5ac",2);
              rect(x-6,y-33,12,2,"#33504b",1);
            }});
          } else if(roll>.79 && free(x,y)){
            oval(x,y,10,5,"#648b48");oval(x,y-3,9,5,"#93ac52");oval(x-2,y-6,2,2,"#fff1b0");oval(x+3,y-4,2.7,2,"#e78263");
          }
        }
        d+=46;
      }
      d-=len;
    }
  }
  function rowOfPlants(u,v,du,dv,n,size,id){
    for(let i=0;i<n;i++){
      const q=point([u+i*du,v+i*dv]);
      if(lush)layer.push({z:q.y,paint:()=>sprite(id,q.x,q.y+1,size)});
    }
  }
  if(classic){
    // Long stone steps, red inlaid paving, clipped hedges and the tree-lined central walk.
    const a=point([300,343]),b=point([425,426]),cx=(a.x+b.x)/2;
    for(let y=0;y<5;y++)rect(a.x,a.y+10+y*29,b.x-a.x,2.6,"#be8b70");
    for(const x of [cx-58,cx+58])rect(x,a.y,2.2,b.y-a.y,"#b68269");
    const q=point([360,358]);
    for(let m=4;m>=0;m--){
      rect(q.x-27-3*m,q.y-6+m*3,54+6*m,20+m*2,"#a88c71",1);
      rect(q.x-26-3*m,q.y-8+m*3,52+6*m,20+m*2,"#e2d7bd",1);
    }
    rect(q.x-14,q.y-16,28,23,"#65594a",1);rect(q.x-10,q.y-13,20,15,"#887461",1);
    rect(q.x-16,q.y-17,32,4,"#bdac8f",1);
    // A small bronze monument silhouette at the centre of the plinth.
    drawScholarBronze(g,q.x,q.y-17);
    for(const u of [313,409]){
      rowOfPlants(u,362,0,26,3,40,12);
      rowOfPlants(u+(u<350?-11:11),362,0,18,4,47,season==="spring"?4:season==="winter"?9:0);
    }
    rowOfPlants(289,435,21,0,7,36,season==="spring"?4:season==="winter"?8:5);
  }
  if(modern){
    for(const [u,v] of [[372,327],[204,276],[755,202],[444,482]])rowOfPlants(u,v,0,0,1,45,14);
    rowOfPlants(457,265,20,0,3,28,11);
    rowOfPlants(437,335,17,0,4,29,12);
    for(const [u,v] of [[282,291],[350,276],[361,350],[347,370],[279,139],[317,205]])rowOfPlants(u,v,0,0,1,47,season==="winter"?8:7);
  }
  if(south)rowOfPlants(498,541,0,18,4,35,11);
  campusStreetFurniture(g,layout,layer,free,lights);
  g.restore();
  for(const b of blocks){
    const p=b.p;
    shape(p.map(t=>({x:t.x+b.roof*.29,y:t.y+b.roof*.112})),"#35523e3d");
    line(p,"#ecdab4",10,true);
    // The observatory is nested in the footprint of the physics building.
    // Composite its dome on the parent roof, without adding a new entrance.
    if(b.name==="天文学系天文台"){
      const parent=blocks.find(q=>q.name==="理化大楼"&&pointInPolygon({x:b.box.x+b.box.w/2,y:b.box.y+b.box.h/2},q.p));
      if(parent){
        const shift=-parent.roof+8;
        layer.push({z:parent.z+.4,paint(){
          g.save();g.translate(0,shift);
          const top={...b,roof:12,storeys:1};
          paintAtlasHouse(g,top,[],c);g.restore();
          lights.push({x:b.box.x+b.box.w*.478,y:b.box.y+shift+4,w:2.9});
        }});
        continue;
      }
    }
    layer.push({...b,paint:()=>paintAtlasHouse(g,b,lights,c)});
  }
  layer.sort((a,b)=>a.z-b.z).forEach(item=>item.paint());
  if(hour!=="day") {
    g.save();
    const tint={dawn:"#e78a553d",dusk:"#9748665a",night:"#1128489b"}[hour];
    g.globalCompositeOperation="source-atop";rect(0,0,width,height,tint);
    if (hour==="night" || hour==="dusk") {
      const power=hour==="night"?1:.68;
      for (const q of lights) {
        const r=q.w?Math.min(12,5+1.65*q.w):42;
        const glow=g.createRadialGradient(q.x,q.y,1,q.x,q.y,r);
        glow.addColorStop(0,"#ffec918c");glow.addColorStop(1,"#ffbd5200");
        g.globalAlpha=power;
        oval(q.x,q.y,r,r,glow);
        if(q.w)rect(q.x-q.w,q.y-1.27,2*q.w,2.54,"#ffebb0",.64);
        else oval(q.x,q.y,3,3,"#ffedab");
      }
    }
    g.restore();
  }
  return canvas;
}

function paintAtlasHouse(g,b,lights,c) {
  const {p,roof:H,storeys,kind,name,box}=b;
  const colors={
    general:["#e8b07b","#bd7656","#f7e3ba"],dorm:["#db9466","#af684c","#eecfa8"],
    library:["#e9ba7c","#b97848","#f9e2b8"],lab:["#eadab8","#afa697","#e7d4ae"],
    gym:["#e4b993","#a97057","#7cb3ab"],canteen:["#efa86d","#c46042","#ffddb0"],
    teaching:["#edaa78","#ae6248","#f7dec1"],hall:["#d98257","#9b513e","#6a9187"],
    swim:["#9acec8","#548c90","#eaffec"],gate:["#f0ce98","#ba885b","#ac6749"]
  };
  const modern=c.key==="gaoxin",classic=c.key==="east";
  const custom=modern ? ({
    library:["#c76248","#893a35","#f0ede2"],lab:["#d9e5df","#8eaaa9","#d3dcdd"],
    dorm:["#e29a75","#b36751","#f8e7ce"],gym:["#a9c9c6","#668589","#90b9c0"],canteen:["#e6b18c","#b77351","#f9ecd4"]
  })[kind] : classic && !["gym","lab","swim"].includes(kind)?["#c97455","#98533e","#eab77f"]:null;
  const [front,side,cap]=custom||colors[kind]||colors.general;
  const campusRed=c.key==="jimei";
  const paint=(q,cl,dy=0)=>{traceShape(g,q,dy);g.fillStyle=cl;g.fill();};
  const outline=(cl,size,dy=0)=>{g.strokeStyle=cl;g.lineWidth=size;traceShape(g,p,dy);g.stroke();};
  const area=p.reduce((sum,t,i)=>{const q=p[(i+1)%p.length];return sum+t.x*q.y-t.y*q.x;},0);
  const points=area>0?p:p.slice().reverse();
  const edges=points.map((q,i)=>[points[(i+1)%points.length],q]).filter(([a,b])=>a.x<b.x-1);
  const wide=edges.slice().sort(([a,b],[m,n])=>(n.x-m.x)-(b.x-a.x))[0];
  const entrance=wide?.[0];
  paint(p,side);
  outline("#936a4f",2);
  for(const [a,q] of edges) {
    const w=q.x-a.x,d=q.y-a.y;
    g.save();g.translate(a.x,a.y);g.transform(1,d/w,0,1,0,0);
    const bright=d>=-.1*w;
    const facade=bright?front:side;
    g.fillStyle=facade;g.fillRect(-.4,-H,w+.8,H);
    g.fillStyle=bright?"#c89368":"#866556";g.fillRect(0,-4,w,4);
    const floor=(H-6)/storeys;
    const cols=Math.floor(w/(modern && kind==="library"?9:kind==="lab"?11:14));
    const bay=w/Math.max(1,cols);
    const doubleHeight=["swim","gym","hall"].includes(kind);
    for(let j=0;j<storeys;j++) {
      const y=-H+j*floor;
      g.fillStyle=bright?"#ffedc1":"#d2b697";g.fillRect(0,y,w,1.65);
      if(!name && j===0 && cols<2)continue;
      for (let i=0;i<cols;i++) {
        const x=i*bay+2.15;
        if(j===storeys-1 && a===entrance && Math.abs(x-w/2)<13)continue;
        const ww=bay-4.2,wh=floor*.58;
        const pane=modern?"#5da7bc":classic?"#426473":kind==="lab"||kind==="library"?"#62a0b0":"#507889";
        g.fillStyle=bright?"#f8dcaf":"#c8aa86";g.fillRect(x-1,y+2,ww+2,wh+2);
        g.fillStyle=bright?pane:"#355f6d";g.fillRect(x,y+2,ww,wh);
        g.fillStyle="#264c5966";g.fillRect(x,y+2,ww,2);
        if(!doubleHeight){
          g.fillStyle="#fff0ceaa";g.fillRect(x+ww/2,y+2,1,wh);
          g.fillStyle="#fef4d3";g.fillRect(x-1,y+wh+2,ww+2,1);
        }
        if(!(modern&&kind==="library") && (j*5+i*3+Math.abs(Math.round(b.z)))%9<3) lights.push({x:a.x+x+ww/2,y:a.y+d*(x+ww/2)/w+y+wh/2+2,w:ww*.43});
      }
    }
    if(modern && (kind==="lab" || kind==="library") && w>30){
      g.fillStyle=kind==="library"?"#a74032":"#ad5144";
      for(let x=1;x<w-2;x+=kind==="library"?9:21)g.fillRect(x,-H,2.6,H-4);
      g.fillStyle="#fff4df";g.fillRect(0,-H,w,3.5);
    }
    if(classic && w>24){
      g.fillStyle="#964b36";g.fillRect(0,-H,w,4);
      g.fillStyle="#f1c18b";g.fillRect(0,-H+3,w,1.5);
    }
    if (w>38) {
      g.fillStyle=bright?"#fff2ce":"#edc599";g.fillRect(.7,-H,2.5,H);
      g.fillRect(w-3.5,-H,2.5,H);
      if (kind==="hall"||kind==="library")for(let x=13;x<w-8;x+=22) {
        g.fillStyle="#fff2d3";g.fillRect(x,-H,3.5,H);g.fillStyle="#835a4647";g.fillRect(x+3,-H,2,H);
      }
    }
    if (a===entrance && w>20 && name) {
      const x=w/2;
      g.fillStyle="#295d65";g.fillRect(x-8,-16,16,16);
      g.fillStyle="#efdaa9";g.fillRect(x-.9,-16,1.8,16);
      g.fillStyle="#a4805d";g.fillRect(x-12,-19,24,5);
      g.fillStyle="#fff4d1";g.fillRect(x-13,-20,26,4);
      if (kind==="canteen") for(let i=0;i<8;i++) {g.fillStyle=i%2?"#fff4cf":"#d45434";g.fillRect(x-14+3.5*i,-20,3.5,6);}
      g.fillStyle="#ffedc6";g.fillRect(x-10,-15,2,16);g.fillRect(x+8,-15,2,16);
      g.fillStyle="#cfac7b";g.fillRect(x-11,0,22,2);
    }
    g.restore();
  }
  paint(p,cap,-H);
  outline("#886444",3.6,-H+1.8);
  outline("#fff3d2",3,-H);
  const {x,y,w,h}=box;
  g.save();traceShape(g,p,-H);g.clip();
  if(modern && (kind==="lab"||kind==="library")){
    g.fillStyle=kind==="lab"?"#d0e0db":"#f8ecdd";g.fillRect(x,y-H,w,h);
    g.fillStyle="#a3b7af63";
    for(let a=0;a<w;a+=18)g.fillRect(x+a,y-H,1,h);
    for(let a=0;a<h;a+=18)g.fillRect(x,y-H+a,w,1);
  }else if(classic && ["hall","library","teaching","dorm","general"].includes(kind)){
    g.fillStyle=kind==="hall"?"#785b4e":"#af674a";g.fillRect(x,y-H,w,h);
    g.fillStyle="#d58762";g.fillRect(x,y-H,w,h*.48);
    g.fillStyle="#edaa7859";for(let a=0;a<w;a+=6)g.fillRect(x+a,y-H,1.45,h);
    g.fillStyle="#814936";g.fillRect(x,y-H+h*.48,w,3);
    g.fillStyle="#efae83";g.fillRect(x,y-H+h*.48,w,1.3);
  }else if(kind==="lab"||kind==="gym"||kind==="swim"){
    const tone=kind==="lab"?"#9dafaa":modern?"#88b3be":"#76a99c";
    g.fillStyle=tone;g.fillRect(x,y-H,w,h);
    g.lineWidth=1.5;
    for(let i=0;i<w;i+=13) {
      g.beginPath();g.moveTo(x+i,y-H);g.lineTo(x+i,y+h-H);
      g.strokeStyle="#f6e9c882";g.stroke();
    }
  } else if (campusRed||kind==="hall"){
    g.fillStyle=campusRed?"#d17245":"#3a8375";g.fillRect(x,y-H,w,h);
    g.strokeStyle=campusRed?"#ec965a":"#5fa88c";g.lineWidth=1.6;
    for(let i=0;i<w+h*2;i+=8) {
      g.beginPath();g.moveTo(x+i,y-H);g.lineTo(x+i,y+h-H);g.stroke();
    }
  } else {
    g.fillStyle="#ab7e4e12";g.fillRect(x,y-H,w,h);
    g.lineWidth=1.1;g.strokeStyle="#f9efcd91";
    for(let i=0;i<w;i+=26){
      g.beginPath();g.moveTo(x+i,y-H);g.lineTo(x+i,y+h-H);g.stroke();
    }
  }
  if(!landmarkRoof(g,b,c,lights) && w>44&&h>24 && (!classic || kind==="lab")){
    g.save();g.translate(x+w*.5,y+h*.5-H);
    g.transform(1,0,0,CAMPUS_DEPTH,0,0);
    const limits=kind==="library"||kind==="lab"?2:1;
    for(let i=0;i<limits;i++){
      const ox=i*26-(limits===2?24:11);
      g.fillStyle="#78533638";g.fillRect(ox+4,-8,23,19);
      g.fillStyle=kind==="library"?"#2a6867":"#7f938c";g.fillRect(ox,-10,23,20);
      g.fillStyle=kind==="library"?"#448f91":"#fff1d0";g.fillRect(ox-1,-11,23,16);
      g.fillStyle=kind==="library"?"#b5dfc9":"#b6b9a8";
      for(let n=0;n<4;n++)g.fillRect(ox+2+n*5,-9,2,12);
    }
    g.restore();
  }
  g.restore();
  outline(modern?"#fffae9":classic?"#f2c197":"#ffebc5",2.7,-H);
  landmarkFront(g,b,c,wide,lights);
  if(kind==="library" && box.w>55 && !["east","gaoxin"].includes(c.key) && wide) {
    const a=entrance,r=wide[1];
    if (!a || r.x-a.x<24)return;
    const x=(a.x+r.x)/2,y=(a.y+r.y)/2-H+3;
    g.save();g.translate(x,y);g.transform(1,(r.y-a.y)/(r.x-a.x),0,1,0,0);
    rounded(g,-14,0,28,16,2,"#195a54");
    for(const f of [-1,1]){g.fillStyle="#fff1b4";g.fillRect(f<0?-8:1,4,7,8);}
    g.restore();
  }
}

function buildSurveyCampus(c) {
  const layout=campusFootprints(c);
  const canvas=campusRaster(c);
  const editData=createEmptyEditData();
  editData.structureRegions=structuredClone(layout.regions);
  const gameData=createEmptyGameData();
  Object.assign(gameData.player,layout.spawn || layout.point(c.spawn),{radius:13});
  return {canvas,gameData,editData};
}
// Walkers and placed objects must stay visible just behind the north wall.
function behindCampusRoof(p,blocks,margin=0) {
  return blocks.some(b=>{
    if(p.x<b.box.x-margin || p.x>b.box.x+b.box.w+margin ||
       p.y<b.box.y-b.roof || p.y>b.box.y+b.box.h)return false;
    for(const dx of margin ? [0,-margin,margin] : [0]){
      for(const rise of [0,b.roof*.5,b.roof]){
        if(pointInPolygon({x:p.x+dx,y:p.y+rise},b.p))return true;
      }
    }
    return false;
  });
}
function occludeBehindBuildings(ctx) {
  const campus=campusBlueprint();
  if(!campus)return;
  const p=state.gameData.player;
  const map=campusFootprints(campus);
  const scale=state.view.scale;
  for (const {p:points,box,roof} of map.blocks) {
    if (p.x<box.x-20 || p.x>box.x+box.w+20 || p.y<box.y-roof-12 || p.y>box.y+box.h)continue;
    const screen=imageToScreen(p);
    const polygon=points.map(imageToScreen);
    ctx.save();
    ctx.beginPath();
    // The convex hull is used solely to clip the portion of the scenery in front.
    const vertices=polygon.concat(polygon.map(q=>({x:q.x,y:q.y-roof*scale}))).sort((a,b)=>a.x-b.x||a.y-b.y);
    const half=pts=>{
      const h=[];
      for(const v of pts){
        while(h.length>1){
          const a=h.at(-2),b=h.at(-1);
          if ((b.x-a.x)*(v.y-a.y)-(b.y-a.y)*(v.x-a.x)>0)break;
          h.pop();
        }
        h.push(v);
      }
      return h.slice(0,-1);
    };
    const hull=half(vertices).concat(half(vertices.reverse()));
    if(!pointInPolygon(screen,hull)){ctx.restore();continue;}
    traceShape(ctx,hull);
    ctx.clip();
    ctx.globalAlpha=.57;
    const source=climateScene?.campus===campus?climateScene.canvas:state.mapImage;
    ctx.drawImage(source,p.x-46/scale,p.y-108/scale,92/scale,122/scale,screen.x-46,screen.y-108,92,122);
    ctx.restore();
  }
}
// Relative origins in metres. The distant Gaoxin campus is a separate inset.
// East, central and west retain their relative offsets in the same projection.
const USTC_WORLD={
  key:"ustc",id:"campus-ustc-v4",area:"四校区",title:"中国科学技术大学",name:"中国科学技术大学",
  first:CAMPUS_PLANS[0].first,theme:"lake",art:0,scale:2.12,mark:"高新 · 东区 · 中区 · 西区",
  offsets:{gaoxin:[205,933],west:[153,186],central:[959,158],east:[1455,153]}
};
function makeUnitedCampus(c) {
  const districts=CAMPUS_PLANS.filter(d=>c.offsets[d.key]).map(d=>{
    const map=campusFootprints({...d,scale:c.scale});
    const [u,v]=c.offsets[d.key];
    const base=map.point([0,0]);
    const dx=Math.round(c.scale*u-base.x);
    const dy=Math.round(c.scale*v*CAMPUS_DEPTH-base.y);
    return {map,d,dx,dy};
  });
  const x0=Math.min(...districts.map(z=>z.dx));
  const y0=Math.min(...districts.map(z=>z.dy));
  const layout={c,districts,borders:[],blocks:[],waters:[],roads:[],bridges:[],links:[],regions:[],width:0,height:0};
  for(const z of districts) {
    const {map,d}=z;
    z.dx-=x0;z.dy-=y0;
    const offset=q=>({...q,x:q.x+z.dx,y:q.y+z.dy});
    z.point=uv=>offset(map.point(uv));
    z.border=map.border.map(offset);
    z.stop=z.point(d.spawn);
    layout.borders.push(z.border);
    layout.width=Math.max(layout.width,z.dx+map.width);
    layout.height=Math.max(layout.height,z.dy+map.height);
    for(const b of map.blocks)layout.blocks.push({...b,zone:d.key,box:offset(b.box),p:b.p.map(offset)});
    for(const field of ["roads","waters"])for(const q of map[field])layout[field].push({...q,p:q.p.map(offset)});
    layout.bridges.push(...map.bridges.map(p=>p.map(offset)));
    layout.regions.push(...map.regions.map(r=>({...r,areas:r.areas.map(a=>({...a,points:a.points.map(offset)}))})));
  }
  const point=(key,p)=>districts.find(z=>z.d.key===key).point(p);
  // Short walking connections across the gaps between the three old campuses.
  layout.links=[
    [point("west",[721,305]),point("central",[49,308])],
    [point("central",[566,316]),point("east",[171,384])]
  ];
  layout.spawn=districts[0].stop;
  return layout;
}

function drawUnitedCampus(c,season,hour){
  const layout=campusFootprints(c);
  const canvas=document.createElement("canvas");
  canvas.width=layout.width;canvas.height=layout.height;
  const g=canvas.getContext("2d");
  g.lineJoin=g.lineCap="round";
  for(const z of layout.districts) {
    const ground=campusRaster(z.map.c,season,hour);
    g.drawImage(ground,z.dx,z.dy);
    ground.width=ground.height=1;
  }
  for(const line of layout.links) {
    for(const [w,color] of [[32,"#836e4c"],[28,"#f0cb88"],[19,hour==="night"?"#56636b":"#8d9a97"],[1.5,"#fff2bb"]]){
      g.setLineDash(w<2?[9,9]:[]);
      g.strokeStyle=color;g.lineWidth=w;traceShape(g,line,0,false);g.stroke();
    }
  }
  return canvas;
}

function currentDistrict(point=state.gameData.player){
  const campus=campusBlueprint();
  if(campus!==USTC_WORLD)return campus;
  const {districts}=campusFootprints(campus);
  const zone=districts.find(z=>pointInPolygon(point,z.border)) ||
    districts.slice().sort((a,b)=>distance(point,a.stop)-distance(point,b.stop))[0];
  return zone.d;
}
function districtForSite(id) {
  return CAMPUS_PLANS.find(d=>id?.startsWith("site-"+d.key+"-"));
}
function districtStop(c) {
  const world=campusFootprints(campusBlueprint());
  return world.districts?.find(z=>z.d.key===c.key)?.stop || world.point(c.spawn);
}

// The area outside the surveyed boundaries is decorative atlas paper. It
// carries no roads or navigable positions, and never becomes part of a save.
let atlasPaper=null;
function makeAtlasPaper(hour,season) {
  const tile=document.createElement("canvas"),w=tile.width=tile.height=912;
  const g=tile.getContext("2d");
  const night=hour==="night";
  const base=hour==="dusk"?"#898c8e":hour==="dawn"?"#e7d3b1":night?"#243e52":
    {spring:"#d3e4ca",summer:"#c4dfc9",autumn:"#d9e4c8",winter:"#dbe6df"}[season];
  const ink=night?"#b6e7d7":"#698a68";
  g.fillStyle=base;g.fillRect(0,0,w,w);
  let seed=15;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  g.lineCap=g.lineJoin="round";
  // Seamless broken contours and a few sparse registration crosses.
  g.strokeStyle=ink;g.lineWidth=1.2;
  for(let i=0;i<20;i++) {
    g.globalAlpha=i%5===0?.165:.095;
    const contour=new Path2D();
    for(let x=0;x<=w;x+=6){
      const a=x/w*2*Math.PI,t=i/20*2*Math.PI;
      const y=w*i/20+78*Math.sin(a+.6*Math.sin(t))+33*Math.sin(a*2-t)+20*Math.cos(4*a+t);
      if(x)contour.lineTo(x,y);else contour.moveTo(x,y);
    }
    for(const off of [-w,0,w]) {
      g.save();g.translate(0,off);g.stroke(contour);g.restore();
    }
  }
  g.globalAlpha=.18;
  for(let x=76;x<w;x+=152)for(let y=76;y<w;y+=152){
    g.beginPath();g.moveTo(x-4,y);g.lineTo(x+4,y);g.moveTo(x,y-4);g.lineTo(x,y+4);g.stroke();
  }
  for(let i=0;i<6500;i++){
    g.fillStyle=i%2===0?ink:"#ffffff";
    g.globalAlpha=.02+rnd()*.09;
    g.fillRect(rnd()*w,rnd()*w,1+rnd()*3,1+rnd());
  }
  for(let n=0;n<21;n++){
    const x=78+rnd()*(w-145),y=72+rnd()*(w-134);
    g.globalAlpha=.035+rnd()*.038;
    g.fillStyle=ink;
    g.beginPath();g.ellipse(x,y,28+rnd()*31,12+rnd()*18,-.34,0,Math.PI*2);g.fill();
    for(let i=0;i<4;i++){
      const a=x-31+i*18+5*rnd(),b=y+19*rnd(),t=12+rnd()*17;
      g.globalAlpha=.11+rnd()*.12;g.strokeStyle=ink;
      g.lineWidth=1.75;
      g.beginPath();g.moveTo(a,b);g.lineTo(a,b-t*.4);
      g.moveTo(a,b-t);g.lineTo(a-t*.31,b-t*.27);
      g.lineTo(a+t*.31,b-t*.27);g.closePath();g.stroke();
    }
  }
  return tile;
}
function underCampus(g,view,width,height){
  if(!campusBlueprint() || state.editorEnabled)return;
  const {season,hour}=campusTime();
  const key=season+hour;
  if(atlasPaper?.key!==key)atlasPaper={key,tile:makeAtlasPaper(hour,season)};
  const {x,y,scale}=view;
  g.save();
  const s=clamp(scale,.48,1.55);
  g.translate(x,y);g.scale(s,s);
  g.fillStyle=g.createPattern(atlasPaper.tile,"repeat");
  g.fillRect(-x/s,-y/s,width/s,height/s);
  g.restore();
}
