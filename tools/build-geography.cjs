// Generate an offline, metre-grid extract (ODbL 1.0) from public OSM map.json files.
// Inputs, source bounds, attributions and hand-placed landmarks are documented in docs/maps.md.
const fs=require("node:fs");
const dir=process.argv[2] || "output/work/layouts";
const schools={gaoxin:["ustc-high.json",875338394],east:["ustc-center.osm.json",262614785],west:["ustc-center.osm.json",259860583],central:["ustc-center.osm.json",298734692],jimei:["xmut-osm.json",1059873383]};
function inside([x,y],p) {
  let c=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const [a,b]=p[i],[m,n]=p[j];
    if((b>y)!==(n>y)&&x<(m-a)*(y-b)/(n-b)+a)c=!c;
  }
  return c;
}
function bounds(p){
  const x=p.map(t=>t[0]),y=p.map(t=>t[1]);
  return [Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];
}
function area(p) {
  return Math.abs(p.reduce((s,b,i)=>{const a=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0))/2;
}
function siteTitle(key,name,[x,y],tags) {
  if(!name || /^(裙楼|门岗|仓库|开关站|主光源|变电所|热交换站|化学品存放仓库|能源保障中心|中科大东区正门|校车队|车库|门诊部|急诊部|实验楼)$/.test(name)) return "";
  if(key==="gaoxin" && /^\d号楼$/.test(name)) return "学生公寓"+name;
  if (/^\d+#$/.test(name)){
    const id=parseInt(name,10);
    if(key==="east" && ![320,321,322,323,215].includes(id)) return "";
    if(key==="west"&&x>640&&id<=5) return "教工宿舍"+id+"号楼";
    return "学生公寓"+id+"号楼";
  }
  return name.replace(/^厦门理工学院 /,"").replace(/(明理园|博学苑|精工园|知行苑) /,"$1").replace(/ \(.+\)$/,"")
    .replace("第三教学楼 A楼、B楼","第三教学楼 A、B 楼").replace("第三教学楼 C楼","第三教学楼 C 楼")
    .replace("原第四教学楼","原四教").replace("国际学院（国际合作与交流部）","国际学院");
}

function extract(key){
  const [filename,id]=schools[key];
  const {elements}=JSON.parse(fs.readFileSync(dir+"/"+filename,"utf8"));
  const nodes=new Map(elements.filter(e=>e.type==="node").map(e=>[e.id,e]));
  const ways=elements.filter(e=>e.type==="way"),byId=new Map(ways.map(e=>[e.id,e]));
  const campus=byId.get(id);
  const [west,south,,north]=bounds(campus.nodes.map(id=>nodes.get(id)).map(n=>[n.lon,n.lat]));
  const project=n=>[Math.round((n.lon-west)*111320*Math.cos((north+south)/360*Math.PI)),Math.round((north-n.lat)*111132)];
  const shape=way=>{
    const p=way.nodes.map(id=>nodes.get(id)).filter(Boolean).map(project);
    return p.filter((v,i)=>!i || v[0]!==p[i-1][0] || v[1]!==p[i-1][1]);
  };
  const border=shape(campus);
  const roads=[],blocks=[],waters=[],courts=[],yards=[];
  const relations=elements.filter(t=>t.type==="relation" && t.tags?.type==="multipolygon");
  const covered=new Set();
  for(const r of relations){
    const t=r.tags;
    if(!t.building && t.natural!=="water" && t.leisure!=="track" && !["也西湖","三鉴湖","眼镜湖","桃花坞（刘斌湖）"].includes(t.name))continue;
    const parts=r.members.filter(m=>m.role==="outer").map(m=>byId.get(m.ref)).filter(Boolean);
    if(!parts.length)continue;
    if(parts.length>1 && r.id!==20397707)continue;
    parts.forEach(w=>covered.add(w.id));
    ways.push({id:-r.id,nodes:parts.flatMap(w=>w.nodes),tags:t});
  }
  for(const w of ways) {
    if(!w.nodes || covered.has(w.id) || w.id===id)continue;
    const t=w.tags||{},p=shape(w);
    if(p.length<2)continue;
    const [x,y,a,b]=bounds(p);
    const center=[Math.round((x+a)/2),Math.round((y+b)/2)];
    const contained=inside(center,border);
    const name=t.name || "";
    if(t.highway && !["motorway","trunk","primary","secondary","tertiary","trunk_link","motorway_link"].includes(t.highway)) {
      if(!p.some(v=>inside(v,border))&&!contained)continue;
      if(t.area==="yes" || name==="图文信息广场") {yards.push([name,p]);continue;}
      const style=t.highway==="steps"?0:["footway","path","cycleway","pedestrian"].includes(t.highway)?1:t.highway==="service"?2:3;
      roads.push([style,p,t.bridge && t.bridge!=="no"?1:0]);
      continue;
    }
    if(!contained || p.length<3)continue;
    if(p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1])p.pop();
    const size=area(p);
    if(t.building && size>100 && t.building!=="construction" && t.building!=="roof") {
      if(key==="central" && center[1]<162 && center[0]<360) continue;
      if(key==="east" && /高科技广场/.test(name))continue;
      const caption=siteTitle(key,name,center,t);
      blocks.push([w.id,caption,p]);
    } else if(t.natural==="water" || ["也西湖","三鉴湖","眼镜湖","桃花坞（刘斌湖）"].includes(name)) {
      if(size>145)waters.push([name,p]);
    } else if(t.leisure==="track" && size>6000) {
      courts.push([w.id,"跑道",p]);
    } else if(t.leisure==="pitch" && size>450) {
      const label=({soccer:"足球场",basketball:"篮球场",tennis:"网球场",badminton:"羽毛球场"})[t.sport];
      if(label)courts.push([w.id,label,p]);
    }
  }
  return {border,roads,blocks,waters,courts,yards};
}
const maps=Object.fromEntries(Object.keys(schools).map(k=>[k,extract(k)]));
const header="// Map geometry © OpenStreetMap contributors, adapted into local game units. ODbL 1.0.\n// https://www.openstreetmap.org/copyright · See docs/maps.md and tools/build-geography.cjs\n";
const text=JSON.stringify(maps).replaceAll(',"border":',',\n"border":').replace(/\],[[](?=-?[0-9]+,"|[0-3],\[\[)/g,'],\n[');
fs.writeFileSync("src/geography.js",header+"const CAMPUS_GEOMETRY="+text+";\n");
for(const [k,c] of Object.entries(maps))console.log(k,c.blocks.length,c.blocks.filter(b=>b[1]).length,c.roads.length,c.waters.map(t=>t[0]),c.courts.length);
