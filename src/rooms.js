// Prepaint each room together with its clickable footprints. An album and
// the room's play field coexist. Custom map backgrounds keep their own layout.
const roomPaintCache=new Map();
function drawInteriorFloorPattern(ctx,x,y,w,h,index,room) {
  if (w<1 || h<1) return;
  const theme=roomTheme(room);
  const modern=["lab","computing","drone","chemistry","biology","bedroom","office"].includes(theme);
  const sports=Object.hasOwn(venueRows,theme);
  const furnished=campusBlueprint() && furnishedScenes.has(theme);
  const art={
    room:(modern||furnished) && actorArt("./assets/campus-rooms.webp"),
    venue:(sports||furnished) && (streetArt.naturalWidth?streetArt:actorArt("./assets/venue-objects.webp")),
    study:furnished && actorArt("./assets/study.webp")
  };
  const {hour,season}=sceneTime();
  const building=peekSelectedBuildingMemory();
  const zone=districtForSite(building?.id)?.key;
  const density=Math.min(window.devicePixelRatio || 1,2,1740/w,1360/h);
  const width=Math.max(1,Math.round(w*density)),height=Math.max(1,Math.round(h*density));
  const key=[theme,width,height,index%3,!!art.room,!!art.venue,!!art.study,!!landscapeArt.naturalWidth,
    hour,season,zone,building?.id].join(":");
  let paint=roomPaintCache.get(key);
  if (!paint) {
    paint=document.createElement("canvas");
    paint.width=width;paint.height=height;
    const g=paint.getContext("2d");
    const scale=Math.min(width/427,height/350);
    g.scale(scale,scale);
    const pieces=[];
    paint.furnishings={pieces,width:width/scale,height:height/scale,theme};
    if(sports)paintSportsVenue(g,width/scale,height/scale,theme,pieces,art);
    else if(modern)modernInterior(g,width/scale,height/scale,theme,art.room,pieces);
    else if(furnished)decorateRoom(g,width/scale,height/scale,theme,pieces,art);
    else paintRoom(g,width/scale,height/scale,theme,index%3,pieces);
    if (roomPaintCache.size>=7) roomPaintCache.delete(roomPaintCache.keys().next().value);
    roomPaintCache.set(key,paint);
  }
  ctx.drawImage(paint,x,y,w,h);
  return paint.furnishings;
}

function paintRoom(g,w,h,role,n,pieces=[]) {
  const box=(x,y,a,b,c,r=0)=>rounded(g,x,y,a,b,r,c);
  const dot=(x,y,a,b,c)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill();
  };
  const path=(points,c,stroke=0)=>{
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    if (stroke) {g.strokeStyle=c;g.lineWidth=stroke;g.lineCap="round";g.stroke();}
    else {g.fillStyle=c;g.closePath();g.fill();}
  };
  const grad=(y,z,a,b)=>{
    const fill=g.createLinearGradient(0,y,0,z);fill.addColorStop(0,a);fill.addColorStop(1,b);return fill;
  };
  const shadow=(x,y,a,b)=>{box(x+2,y+6,a+1,b,"#753e2930",6);box(x+1,y+3,a,b,"#753e2922",5);};
  let seed=18+n;
  const rng=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const colors=["#ad5140","#54887a","#6194a0","#cb8843","#e2b863","#536177","#d98a73","#855243","#78a267"];
  const lawn=role==="garden",sport=role==="gym",pool=role==="swim";
  const shelves=role==="library"||role==="market";
  const arts=["arts","museum","music"].includes(role);
  const science=role==="lab";
  const food=role==="canteen";
  const bed=role==="bedroom";
  const cool=science||pool;
  const wall=Math.round(Math.min(111,h*.245));
  function plant(x,y,s=1) {
    g.save();g.translate(x,y);g.scale(s,s);
    dot(3,1,16,6,"#6344313b");
    box(-10,-14,20,16,"#ae5c3b",4);box(-9,-14,15,15,"#da8153",4);
    box(-12,-18,24,6,"#ec9961",2);dot(0,-18,10,2,"#785139");
    for(let i=0;i<7;i++){
      g.save();g.translate(0,-17);g.rotate((i%2===1?-1:1)*(i%4)*.44+(rng()-.5)*.7);
      const len=14+rng()*12;
      dot(1,-len*.68,6,len*.75,["#377254","#679e57","#789f43","#2e7d5c"][i%4]);
      path([[0,0],[2,-len]],"#bbce75",.85);g.restore();
    }
    g.restore();
  }
  function windowPane(x,y,W,H) {
    box(x-4,y-4,W+8,H+11,"#9d6849",3);box(x-3,y-3,W+6,H+8,"#fff2c3",2);
    box(x,y,W,H,grad(y,y+H,"#79b8c8","#ebf1c6"));
    g.save();g.beginPath();g.rect(x,y,W,H);g.clip();
    dot(x+W*.6,y+H*.26,19,4,"#fff7dcaa");
    for(let i=0;i<14;i++){
      const X=x+W*rng(),Y=y+H*(.48+.55*rng());
      dot(X,Y,13,14,["#82aa60","#619c77","#b4c869","#e0bb57"][i%4]);
      dot(X-4,Y-5,6,6,"#fff5b454");
    }
    path([[x+W*.45,y],[x+W*.78,y],[x+W*.4,y+H],[x+W*.04,y+H]],"#ffffef40");
    g.restore();
    for(const v of [.33,.67]) box(x+W*v-2,y,4,H,"#ffefc3");
    box(x,y+H*.28,W,4,"#fff5d2");
    box(x-8,y+H,W+16,6,"#b67241",2);
    box(x-9,y+H-1,W+18,4,"#ffda8d",2);
    for(const side of [1,-1]){
      const a=x+(side===1?0:W);
      path([[a-6*side,y-4],[a+15*side,y-4],[a+6*side,y+H*.7],[a+10*side,y+H-1],[a-7*side,y+H]],"#4c8b78");
      path([[a+3*side,y-3],[a,y+H*.67]],"#94c8a0",3);
      box(a-6,y+H*.67,12,3,"#efba52",1);
    }
  }
  function bookcase(x,y,W=92,H=93) {
    pieces.push({id:13,x,y,w:W,h:H});
    shadow(x,y+4,W,H);
    box(x,y,W,H,"#78432e",3);box(x+1,y+2,W-4,H-7,"#b97140",2);
    box(x+5,y+3,W-10,H-11,"#563c31",1);
    for (let i=0;i<3;i++){
      const section=(H-12)/3,b=y+5+section*(i+1);
      for (let u=x+7;u<x+W-10;) {
        const a=3+Math.floor(rng()*5);
        const bh=section*(.46+rng()*.37);
        box(u,b-bh,a,bh,colors[Math.floor(rng()*colors.length)],.9);
        box(u+.5,b-bh+2,a-1,1,"#fff1b596",.5);
        box(u+1,b-5,a-2,1.8,"#ffefc594",.5);
        u+=a+.6;
        if (rng()<.09) u+=5;
      }
      box(x+4,b,W-8,4,"#b97743",1);box(x+3,b,W-6,1.4,"#efb368",1);
    }
    box(x-3,y-2,W+6,6,"#da9452",2);box(x-2,y-3,W+4,2.2,"#ffca7e",1);
    box(x+3,y+H-4,W-6,2.6,"#f7ba6a",1);
  }
  function worktop(x,y,W=104,H=51) {
    shadow(x,y+13,W,H);
    for(const dx of [5,W-13]) box(x+dx,y+H-2,8,17,"#774932",1.4);
    box(x,y+7,W,H,"#93512f",4);box(x,y,W,H+3,"#b46d36",4);
    box(x+1,y,W-2,H,grad(y,y+H,"#f8c476","#dc9550"),3);
    box(x+3,y+1,W-6,2,"#ffdb8c",1);
    for (let i=1;i<4;i++) box(x+3,y+H*i/4,W-6,.8,"#b578443b");
    for (let i=0;i<8;i++) box(x+5+rng()*(W-32),y+5+rng()*(H-8),rng()*19+5,.8,"#ffdc935c");
  }
  function chair(x,y,paint="#387868") {
    dot(x,y+8,20,9,"#703e283a");
    box(x-14,y-9,28,20,"#784732",5);box(x-14,y-10,28,17,"#bc7842",4);
    box(x-11,y-8,22,15,paint,4);
    box(x-14,y+8,5,8,"#77452b",1);box(x+9,y+8,5,8,"#77452b",1);
    box(x-16,y-3,32,14,"#965a32",4);box(x-16,y-5,32,11,"#d68846",4);
    box(x-14,y-4,28,2,"#ffbc67",1);
  }
  function book(x,y) {
    g.save();g.translate(x,y);g.rotate(-.13);
    box(-1,2,32,20,"#8e5037",2);box(0,0,30,19,"#fff6cf",1.5);
    box(14,0,1.5,19,"#dfc394");
    for(let i=0;i<4;i++)for (const d of [3,18])box(d,4+i*3,9-i%2*3,.95,"#c0986e");
    box(13,10,2,13,"#cd5741");g.restore();
  }
  function lamp(x,y) {
    const glow=g.createRadialGradient(x,y-1,4,x,y,31);
    glow.addColorStop(0,"#fff2aebb");glow.addColorStop(1,"#fff4b000");
    dot(x,y,32,28,glow);dot(x,y+3,9,4,"#805430");dot(x,y+1,8,3,"#e5b25c");
    box(x-1.6,y-18,3.2,20,"#926a32");
    box(x-11,y-18,22,8,"#2d604d",3);box(x-12,y-22,24,10,"#388763",5);
    box(x-8,y-21,13,2,"#a2be7f",1);box(x-10,y-12,20,3,"#fff4a8",2);
  }
  function desk(x,y,W=108) {
    pieces.push({id:food?14:12,x,y,w:W,h:72});
    worktop(x,y,W);chair(x+W/2,y+57);
    if (science || role==="office"){
      box(x+W/2-6,y+12,12,16,"#314957",2);box(x+W/2-18,y-2,36,24,"#334e58",3);
      box(x+W/2-15,y+1,30,17,"#6db2bc",1);
      box(x+W/2-16,y+31,32,10,"#eee6c7",2);
      for(let v=0;v<3;v++)box(x+W/2-13,y+33+v*2.5,25,1.2,"#a8a890");
      if (science) {
        for (let i=0;i<3;i++) {
          const a=x+12+i*6;
          box(a,y+13,5,17,"#fffce1",2);box(a+1,y+18,3,10,["#cc763e","#53988c","#da6376"][i],1);
        }
      }
    } else if (food) {
      for(const u of [x+W*.25,x+W*.7]) {
        dot(u,y+24,15,11,"#8f522d");dot(u,y+21,15,11,"#fff1cd");dot(u,y+20,11,7,"#bc6a31");
        dot(u-4,y+18,5,3,"#6f9e58");dot(u+5,y+20,4,4,"#ffc94a");
        for (const shift of [0,3]) box(u+17+shift,y+12,1.4,23,"#954732");
      }
    } else {
      book(x+W*.32,y+18);lamp(x+17,y+14);
      box(x+W-27,y+7,19,23,"#3c6e71",2);
      box(x+W-25,y+9,15,2,"#b3d5ab");box(x+W-25,y+27,16,2,"#fff1c8");
    }
  }
  function bunk(x,y) {
    shadow(x,y+7,85,123);
    box(x-3,y-9,91,34,"#a15838",5);box(x,y-7,85,32,"#d3884d",4);
    box(x,y+7,85,123,"#7b4933",5);box(x,y,85,123,"#fff4cf",6);
    box(x+10,y+14,65,24,"#cabe99",8);box(x+10,y+11,65,24,"#fffef1",8);
    box(x,y+42,85,79,"#347478",4);box(x+2,y+41,81,75,"#64a8a4",5);
    for (let i=0;i<6;i++) box(x+5+i*13,y+46,5,68,"#e5f8ca36");
    for (let i=0;i<4;i++) box(x+2,y+60+i*15,81,5,"#e3f1c334");
    box(x-1,y+38,87,18,"#9ed2be",4);box(x-1,y+52,87,3,"#ecf5db",1);
    box(x-2,y+113,89,14,"#a05e35",4);box(x-2,y+111,89,8,"#eeae62",3);
  }
  function painting(x,y,W,H) {
    box(x+2,y+3,W,H,"#74442640",2);box(x,y,W,H,"#955b3c",2);
    box(x+2,y+2,W-4,H-4,"#f5ce80",1);box(x+5,y+5,W-10,H-10,"#f9ebcc");
    box(x+7,y+7,W-14,H-14,"#81b4be");
    dot(x+W*.68,y+H*.34,W*.11,W*.11,"#ffe393");
    path([[x+7,y+H-7],[x+W*.46,y+H*.38],[x+W-7,y+H-7]],"#61845e");
    path([[x+W*.3,y+H-7],[x+W*.69,y+H*.58],[x+W-7,y+H*.7],[x+W-7,y+H-7]],"#949e5b");
  }
  function track() {
    box(0,0,w,h,grad(0,h,"#b1cf7b","#6eac78"));
    for (let i=0;i<16;i+=2)box(w*i/16,0,w/16,h,"#cce99838");
    if (sport) {
      for(let i=0;i<5;i++){
        g.lineWidth=9;g.strokeStyle=i%2?"#efac78":"#db8964";g.beginPath();
        g.roundRect(7+i*9,7+i*9,w-14-i*18,h-14-i*18,60-i*6);g.stroke();
      }
      g.strokeStyle="#fff7d4";g.lineWidth=2;
      g.strokeRect(66,63,w-132,h-126);g.strokeRect(w/2,63,0,h-126);
      g.strokeRect(66,h/2-51,51,102);g.strokeRect(w-117,h/2-51,51,102);
      g.beginPath();g.arc(w/2,h/2,43,0,Math.PI*2);g.stroke();
      dot(w*.42,h*.55,10,6,"#56663b83");dot(w*.42,h*.55-5,8,8,"#fff5d8");dot(w*.42,h*.55-5,4,3,"#38403a");
    } else if (pool) {
      box(0,0,w,h,"#f3deb4");
      box(29,34,w-58,h-68,"#fff7e2",10);box(36,41,w-72,h-82,grad(41,h-41,"#4ea6b9","#73cfce"),8);
      for(let k=0;k<200;k++)box(44+rng()*(w-104),51+rng()*(h-102),7+rng()*12,1.2,"#fffadb55");
      for(let i=1;i<=4;i++){
        const x=36+i*(w-72)/5;
        for(let k=42;k<h-46;k+=6)box(x,k,4,6,k%12?"#fff1c9":"#de7851",1);
      }
      for(let i=0;i<5;i++)box(36+(i+.5)*(w-72)/5-12,h-45,24,15,"#477592",3);
    } else {
      box(w/2-39,0,78,h,"#edd5a0");box(0,h/2-29,w,58,"#edd5a0");
      for (let i=0;i<230;i++){
        const x=rng()*w,y=rng()*h;
        if (Math.abs(x-w/2)<53 || Math.abs(y-h/2)<41) continue;
        dot(x,y,2+rng()*3,1+rng()*3,["#84b464","#efd875","#fff0cd","#e9916d"][i%4]);
      }
      for (const x of [w*.23,w*.77]) for (const y of [h*.22,h*.78]) {
        shadow(x-38,y,76,25);
        for(let i=0;i<4;i++)box(x-38,y+i*7,76,6,i%2?"#ab633c":"#cb8851",2);
        for(const dx of [-31,31]) box(x+dx,y-1,4,29,"#3e5b4e",1);
        plant(x-55,y+15,1.3);
      }
    }
  }
  if(lawn||sport||pool) return track();

  const plank=cool?["#b5d4cb","#bad9ce","#c7ddd0"]:["#edc38a","#eab677","#ecc088","#f1c78f","#ebb87c"];
  box(0,0,w,h,cool?"#93b8ad":"#bf8b59");
  for(let i=0;i<h/16;i++){
    for(let j=-1;j<w/98;j++){
      const x=j*98+(i%3)*31,y=i*16;
      box(x+.35,y,97.4,15.5,plank[Math.floor(rng()*plank.length)]);
      box(x+.7,y+.3,96,.75,"#ffefbb91");
      for(let k=0;k<3;k++) box(x+rng()*58+2,y+3+rng()*11,rng()*27+6,.6,"#a15f331e");
      if (rng()>.65)dot(x+11+rng()*73,y+6+rng()*6,3.2,.8,"#aa563f24");
    }
  }
  box(0,0,w,wall,grad(0,wall,cool?"#e9efd9":"#ffebbe",cool?"#aed0c5":"#f8cb87"));
  for(let x=4;x<w;x+=14)box(x,0,2,wall,"#fff9cb61");
  box(0,0,w,6,"#845433");
  box(0,5,w,4,"#c28c4c");
  box(0,wall-24,w,27,cool?"#619380":"#ae673e");
  for(let x=0;x<w;x+=18)box(x+1,wall-21,16,18,cool?"#72af99":"#c5834d");
  box(0,wall-24,w,4,"#ebb369");
  box(0,wall,w,4,"#75462e");
  box(0,wall+4,w,18,grad(wall+4,wall+22,"#763a2433","#763a2400"));
  for(const x of [0,w-9]){
    box(x,0,9,h,"#95573a");box(x+1,0,6,h,"#ca8448");
  }
  box(0,h-8,w,8,"#8a4e2f");box(0,h-9,w,4,"#f1bd71");
  // Sunlight and the patterned rug leave the centre clear for the player.
  const cx=w*.5,cy=h*.55,rx=Math.min(w*.22,152),ry=Math.min(h*.18,110);
  const fabric=n===1?"#bf7354":science?"#548a96":"#4a8a78";
  if(!food && role!=="teaching" && !science) {
    box(cx-rx,cy-ry+4,rx*2,ry*2,"#97594152",9);
    for(let k=-rx+3;k<rx-3;k+=5)for(const side of [-1,1])box(cx+k,cy+ry*side-5,2,10,"#fff2ca");
    box(cx-rx,cy-ry,rx*2,ry*2,"#e8d9ac",7);
    box(cx-rx+2,cy-ry+2,rx*2-4,ry*2-4,fabric,6);
    for(const m of [7,12]){
      g.lineWidth=1.3;g.strokeStyle="#f0d597";
      g.beginPath();g.roundRect(cx-rx+m,cy-ry+m,rx*2-2*m,ry*2-2*m,4);g.stroke();
    }
    for(const side of [-1,1]) for(const dir of [-1,1]) {
      const x=cx+side*(rx-11),y=cy+dir*(ry-11);
      path([[x-6,y],[x,y-6],[x+6,y],[x,y+6]],"#f8c576");
    }
    for(let u=-4;u<=4;u++)for(let v=-2;v<=2;v++){
      const x=cx+u*rx/5.4,y=cy+v*ry/3.3;
      path([[x-3,y],[x,y-3],[x+3,y],[x,y+3]],"#ffdd9944");
    }
  }
  if (role==="teaching"||science) {
    box(cx-100,14,200,wall-23,"#985e3c",4);box(cx-96,18,192,wall-31,science?"#fdf7d9":"#386859",2);
    const chalk=science?"#628791":"#fff6d0";
    for(let i=0;i<3;i++)box(cx-81,32+i*9,70-i*13,1.3,chalk);
    path([[cx+18,28],[cx+18,wall-25],[cx+72,wall-25]],chalk,1.3);
    path([[cx+16,wall-31],[cx+32,wall-42],[cx+42,wall-38],[cx+69,29]],chalk,1.6);
    box(cx-106,wall-13,212,5,"#dda15a",2);box(cx+38,wall-19,21,6,"#b2573c",1);
    windowPane(w-94,20,65,wall-45);
    worktop(cx-41,wall+7,82,25);book(cx-18,wall+9);
  } else if (food) {
    for(let i=0;i<3;i++){
      const x=cx-166+112*i;
      box(x,18,106,wall-8,"#955c42",3);box(x+3,22,100,wall-16,"#4e615a",2);
      for(let j=0;j<10;j++){
        box(x+3+j*10,17,10,19,j%2?"#fff2c6":"#da6544",3);
      }
      worktop(x-1,wall-16,108,24);
      for(let j=0;j<4;j++) {box(x+6+j*25,wall-13,20,16,"#ffefcf",3);box(x+8+j*25,wall-11,16,11,colors[(j+i*2)%7],2);}
    }
  } else {
    windowPane(cx-59,17,118,wall-44);
    if (shelves) {
      bookcase(16,wall-71,cx-95,86);bookcase(cx+79,wall-71,cx-95,86);
      plant(cx-42,wall-23,.49);plant(cx+36,wall-23,.6);
    } else if (arts) {
      painting(38,21,80,wall-31);painting(w-122,21,80,wall-31);
    } else {
      painting(45,23,53,wall-35);
      bookcase(w-114,wall-70,94,77);
    }
    for(const [a,b] of [[-54,-28],[-21,5],[12,50]]) {
      path([[cx+a,wall-19],[cx+b,wall-19],[cx+b-93,h*.67],[cx+a-99,h*.67]],"#fff0ae42");
    }
  }
  if (bed) {
    bunk(24,wall+24);desk(w-133,wall+32);plant(w-30,wall+128,.86);
    if(h>405){bunk(w-111,h-159);desk(36,h-128);}
    else plant(w*.62,h-32,.9);
  } else {
    const y=wall+(h>395?53:30);
    if (arts && role!=="music") {
      for(const x of [36,w-104]){
        box(x+30,y-6,6,84,"#955333",2);box(x+11,y+18,6,61,"#ad6b3e",2);
        box(x+50,y+18,6,61,"#ad6b3e",2);painting(x,y,67,58);
      }
    } else if (role==="music") {
      box(22,y,96,77,"#4e3931",6);box(26,y+3,88,32,"#674431",3);
      for(let i=0;i<14;i++){
        box(26+i*6.3,y+39,5.9,23,"#fff7cd",1);
        if(i%7!==2&&i%7!==6)box(30+i*6.3,y+39,4,15,"#213836",.6);
      }
      book(53,y+17);chair(66,y+84);desk(w-129,y);
    } else {
      desk(22,y);desk(w-130,y);
    }
    if (h>409) {
      if(shelves){bookcase(24,h-137,104,85);bookcase(w-128,h-137,104,85);}
      else {desk(26,h-139);desk(w-134,h-139);}
      plant(48,h-138,.86);plant(w-38,h-142,1.18);
    } else {
      plant(w-38,h-49,1.1);plant(39,h-49);
    }
    if(w>610){desk(cx-54,h-110);}
  }
  if (!shelves) {plant(30,wall+22);plant(w-24,wall+20,.8);}
  for(let i=0;i<36;i++)dot(w*.24+rng()*w*.38,wall+rng()*h*.47,.3+rng(),.3+rng(),"#fff8c9af");
  const shade=g.createRadialGradient(cx,cy,66,cx,cy,Math.max(w,h)*.69);
  shade.addColorStop(0,"#fff2c800");shade.addColorStop(1,"#6a3b251a");
  box(0,0,w,h,shade);
}
function roomArrival(room) {
  if(!campusBlueprint())return {x:.5,y:.5};
  const theme=roomTheme(room);
  return theme==="tennis" || theme==="badminton"?{x:.345,y:.64}:
    theme==="swim"?{x:.42,y:.63}:theme==="basketball"?{x:.39,y:.61}:{x:.5,y:.5};
}
function roomTheme(room) {
  const building=peekSelectedBuildingMemory();
  const category=campusCategory(building);
  const type=room?.type || (campusBlueprint() && els.gamePanel.querySelector('[data-game-field="newRoomType"]')?.value) || getBuildingRule(building).rooms[0];
  if(type==="寝室")return "bedroom";
  if(["basketball","badminton","tennis"].includes(category) && type==="跑道")return category;
  if(type==="篮球场")return "basketball";
  if(type==="羽毛球场")return "badminton";
  if(type==="网球场")return "tennis";
  if(type==="足球场")return "football";
  if(type==="跑道")return "gym";
  if(type==="健身房")return "gymRoom";
  if(type==="乒乓球场")return "tableTennis";
  if(/看台|场边长椅/.test(type))return category;
  if(type==="社团活动室")return "arts";
  if(type==="大厅"||type==="接待大厅")return "lobby";
  if(/休息区|公共客厅|会客厅|活动室|值班室/.test(type)&&category!=="garden")return "lounge";
  if(type==="游泳池")return "swim";
  if(/咖啡|湖畔书吧|窗边小桌|露台/.test(type))return "cafe";
  if(/衣房/.test(type))return "laundry";
  if(/储物区|等候区/.test(type))return "lockers";
  if(/候诊|咨询台/.test(type))return "clinic";
  if(/办事大厅|接待/.test(type))return "reception";
  if(/档案|查阅|老照片/.test(type))return "archive";
  if(/观测/.test(type))return "observatory";
  if(/工位|机房/.test(type))return "computing";
  if(/无人机/.test(type))return "drone";
  if(/化学/.test(type))return "chemistry";
  if(/生物/.test(type))return "biology";
  if(/仪器/.test(type))return "lab";
  if(type==="实验室")return category==="lab"&&/生命|医学|化学|生物|物理|仪器|光学/.test(getBuildingDisplayName(getStructureRegionById(building?.id),building))?"lab":"computing";
  if(/自习|阅览|书库/.test(type))return "library";
  if(type==="办公室")return "office";
  if(/会议|报告厅|礼堂/.test(type))return type==="会议室"?"office":"hall";
  if(/展厅|陈列室/.test(type))return "museum";
  if(/便利|小卖部|超市|收银台/.test(type))return "market";
  if(/排练室|琴房|音乐/.test(type))return "music";
  if(/教室|研讨室/.test(type))return "teaching";
  return category==="other"||category==="dormitory"?"lobby":category;
}
function modernInterior(g,w,h,theme,img,pieces=[]) {
  const bed=theme==="bedroom",office=theme==="office";
  const lab=["lab","chemistry","biology"].includes(theme);
  const drone=theme==="drone",tech=theme==="computing"||drone;
  const night=campusBlueprint()&&["night","dusk"].includes(campusTime().hour);
  const wall=Math.min(110,h*.236);
  const tile=bed?16:37;
  const rect=(x,y,w,h,color,r=0)=>rounded(g,x,y,w,h,r,color);
  const floor=bed?["#f1d9b1","#e7cba4","#eed4ac","#e3c498"]:lab?["#ccdad9","#d5e0df","#d5e0db","#d4dfde"]:["#e1e1d8","#e5e6dd","#e7e5dc","#e0e1db"];
  const dark=bed?"#82847a":tech?"#578a93":"#759794";
  const wallColor=g.createLinearGradient(0,0,0,wall);
  wallColor.addColorStop(0,bed?"#faf2dd":"#f8f9f3");wallColor.addColorStop(1,bed?"#e2d9bd":"#d2e5e2");
  rect(0,0,w,h,bed?"#ccac85":"#bdceca");
  for(let i=0;i<(h-wall)/tile;i++){
    const dx=bed?90:tile;
    for(let j=-1;j<w/dx;j++){
      const x=j*dx+(bed?i%3*30:0),y=wall+i*tile;
      rect(x+.3,y+.25,dx-.6,tile-.45,floor[Math.abs(i*13+j*7+i*j)%4]);
      rect(x+.3,y+.25,dx-.5,.65,"#fffdfa71");
      if(bed)rect(x+6+(i*23+j*13)%42,y+4+i%5,16+Math.abs(j%4)*8,.6,"#ba91683b");
    }
  }
  rect(0,0,w,wall,wallColor);
  rect(0,0,w,5,dark);rect(0,wall-5,w,6,dark);
  rect(0,wall-6,w,1.3,"#faf9e8");
  for(const side of [0,w-6])rect(side,0,6,h,dark);
  rect(0,h-6,w,6,dark);
  const window=(x,y,width,height)=>{
    rect(x-4,y-4,width+8,height+11,"#9cb0b0",3);rect(x-3,y-3,width+6,height+7,"#f9fffc",3);
    campusVista(g,x,y,width,height);
    g.save();g.beginPath();g.rect(x,y,width,height);g.clip();
    for(let i=0;i<3;i++){
      g.fillStyle="#fffbed4d";g.beginPath();g.moveTo(x+i*width*.4,y);g.lineTo(x+i*width*.4+18,y);
      g.lineTo(x+i*width*.4-17,y+height);g.lineTo(x+i*width*.4-35,y+height);g.fill();
    }
    g.restore();
    for(const a of [.25,.5,.75])rect(x+a*width-1.6,y,3.2,height,"#f6f8ec");
    rect(x,y+height*.32,width,3,"#f9fff8");
    rect(x-7,y+height+1,width+14,5,"#f5f4ed",2);
    for(const f of [-1,1]){
      const a=x+(f===1?width-7:-5);
      rect(a,y-4,12,height+5,bed?"#547b9c":"#70a3a6",2);
      rect(a+4,y-4,5,height+5,bed?"#8cb3ca":"#b3d4ca",2);
    }
  };
  window(w*.34,15,w*.32,wall-31);
  const cx=w/2;
  for(let i=0;i<4;i++){
    const x=w*(.36+i*.075);
    g.fillStyle=night?"#fff6b61c":"#fffbdc84";g.beginPath();g.moveTo(x,wall+4);g.lineTo(x+w*.066,wall+4);
    g.lineTo(x+w*.066-50,h*.72);g.lineTo(x-50,h*.72);g.fill();
  }
  const prop=(id,x,y,size)=>{
    const ratio=[1,1,.6,.84,.96,.96,1,.7,.98,.98,.91,.92][id]||1;
    const portion=id===8||id===9?.74:id===4||id===5?.86:1;
    pieces.push({id,x:x-size*ratio/2,y:y-size*portion,w:size*ratio,h:size*portion});
    g.save();g.fillStyle="#40484336";g.beginPath();g.ellipse(x+2,y-2,size*.44,size*.082,0,0,Math.PI*2);g.fill();
    g.shadowColor="#25445022";g.shadowBlur=6;g.shadowOffsetY=3;
    if(img)figureFrame(g,img,4,3,id%4,Math.floor(id/4),x,y,size);
    else pendingProp(g,x,y,size*ratio,size*portion);
    g.restore();
  };
  if(bed) {
    const a=Math.min(w*.284,h*.335);
    const inset=w*.163;
    // Two pairs facing a broad central aisle. Each sprite is a desk under its own bed.
    prop(0,inset,a+11,a);prop(1,w-inset,a+11,a);
    const low=h-(h/w>1.05?64:24);
    prop(1,inset,low,a);prop(0,w-inset,low,a);
    prop(2,w*.592,wall+30,57);
    prop(11,w*.405,wall+30,49);
    const mat=Math.min(w*.3,140);
    rect(cx-mat/2,h*.72,mat,h*.15,"#bfb9a1",8);
    rect(cx-mat/2,h*.72-2,mat,h*.15,"#7197a0",8);
    for(let i=0;i<5;i++)rect(cx-mat/2+5,h*.72+5+i*(h*.15-11)/4,mat-10,1.2,"#a9c4c1");
  }else{
    const edge=Math.min(w*.19,112,h*.28);
    const y=Math.max(wall+27,edge+18);
    prop(tech?7:3,w*.072,y,edge*.92);
    prop(tech?4:lab?8:5,w*.224,y,edge*.98);
    prop(10,w*.758,wall+12,edge*.88);
    prop(2,w*.934,wall+18,edge*.74);
    prop(11,w*.855,wall+30,edge*.48);
    const lower=h-(h/w>1.05?65:29),desk=Math.min(w*.208,h*.267,135);
    if(lab){
      prop(theme==="chemistry"?9:8,w*.17,lower,desk*1.17);
      prop(theme==="biology"?8:9,w*.83,lower,desk*1.17);
      prop(5,cx,lower+3,desk*.89);
    }else{
      prop(4,w*.141,lower,desk);
      prop(5,w*.853,lower,desk);
      prop(drone?6:office?3:4,w*.38,lower,desk*.94);
      prop(tech&&!drone?6:5,w*.61,lower,desk*.9);
      if(h>435) {
        prop(4,w*.136,h*.55,edge*.94);
        prop(drone?6:5,w*.867,h*.55,edge*.94);
      }
    }
    if(tech) {
      prop(drone?6:5,w*.586,y,edge*.9);
      prop(4,w*.407,y,edge*.9);
    }
  }
  if(night)rect(0,0,w,h,"#2c3b511e");
  const vignette=g.createRadialGradient(cx,h*.54,40,cx,h*.54,Math.max(w,h)*.73);
  vignette.addColorStop(0,"#fff1d500");vignette.addColorStop(1,"#664c2c26");rect(0,0,w,h,vignette);
}
const ROOM_GEAR={
  "电脑":{id:5,description:"接上电源，屏幕亮了。给今天新建个文件夹吧。"},
  "冰箱":{id:2,description:"打开门，冷气扑过来。最上面那排还空着一个位置。"},
  "工位":{id:4,description:"两块屏幕，一杯水，还有一盆刚发出新叶的绿植。"},
  "无人机模型":{id:6,description:"小小的四旋翼模型停在展台上。旁边放着一张校园俯瞰图。"}
};
function gearIcon(name) {
  const id=ROOM_GEAR[name].id;
  return `<i class="gear-icon" style="background-position:${id%4*100/3}% ${Math.floor(id/4)*50}%"></i>`;
}
// An indoor camera operates on the original room rectangles. Zooming into a
// room changes the projection only. Old indoor pin coordinates never move.
let indoorStage=null;
function focusCell() {
  if(!isInsideBuildingView()||!campusBlueprint()||state.floorOverview)return null;
  const b=peekSelectedBuildingMemory();
  if(!b || b.rooms.length<2)return null;
  const id=state.gameData.selectedRoomId;
  return getInteriorRoomLayout(b).cells.find(c=>c.room.id===id)||null;
}
function bindFloorView(){
  byId("mapFrame").insertAdjacentHTML("beforeend",'<div id="roomTools"><button id="roomPlay" type="button" class="bare" hidden></button><button id="floorPhotos" type="button" class="bare" hidden></button><button id="floorMode" type="button" class="bare" hidden></button></div>');
  byId("roomPlay").onclick=openRecess;
  byId("floorPhotos").onclick=()=>{
    const room=getSelectedRoom();
    if(!isInsideBuildingView()||!room?.photos.length)return;
    const r=recordedPlaces().find(rec=>rec.entity===room);
    if(r)openViewer(r.photos,recordCaption(r));
  };
  byId("floorMode").onclick=()=>{
    stopWalking();
    state.floorOverview=!state.floorOverview;
    state.freeView=false;
    renderGamePanel({force:true});queueDraw();
  };
}
function updateFloorView(){
  const control=byId("floorMode");
  if(!control)return;
  const rooms=peekSelectedBuildingMemory()?.rooms;
  const play=byId("roomPlay");
  const activity=isInsideBuildingView() && activityInRoom(getSelectedRoom());
  play.hidden=!activity;
  if(activity && play.textContent!==activity.label)play.innerHTML=ink("spark")+activity.label;
  const album=byId("floorPhotos");
  const count=isInsideBuildingView()&&campusBlueprint()&&getSelectedRoom()?.photos.length;
  album.hidden=!count || !!state.floorOverview;
  if(!album.hidden&&album.dataset.size!==String(count)){
    album.dataset.size=String(count);
    album.innerHTML=ink("photo")+"相册 "+count;
  }
  control.hidden=!(isInsideBuildingView()&&campusBlueprint()&&rooms?.length>1);
  if(control.hidden)return;
  const mode=!!state.floorOverview;
  const text=mode?"看当前房间":"看全层 · "+rooms.length;
  if(text!==control.textContent)control.innerHTML=ink(mode?"zoom":"layers")+text;
  control.setAttribute("aria-pressed",String(mode));
}
// Six or more rooms used to be laid out again whenever the viewport changed,
// even when only the bottom drawer had moved. Recover the old grid once from
// the rooms that own the existing pins. Never move pins that still fit.
function recoverFloorLayout(building,location){
  const rooms=building.rooms,count=rooms.length;
  if(count<6 || building.floorColumns)return;
  const normal=Math.ceil(Math.sqrt(count));
  const points=[];
  rooms.forEach((room,i)=>{
    for(const spot of room.spots)points.push({i,point:spot});
    if(location.kind==="building" && location.buildingId===building.id && location.roomId===room.id)
      points.push({i,point:building.interiorPlayer});
  });
  building.floorColumns=normal;
  if(!points.length)return;
  const cell=(i,cols)=>{
    const rows=Math.ceil(count/cols);
    const dx=(INTERIOR_MAP_WIDTH+10)/cols,dy=(INTERIOR_MAP_HEIGHT+10)/rows;
    return {x:i%cols*dx,y:Math.floor(i/cols)*dy,w:dx-10,h:dy-10};
  };
  const fit=({i,point},cols)=>{
    const {x,y,w,h}=cell(i,cols);
    const u=(point.x-x)/w,v=(point.y-y)/h;
    return u>=0 && u<=1 && v>=0 && v<=1 ? {u,v,d:Math.hypot(u-.5,v-.5)}:null;
  };
  const choices=[];
  const max=Math.min(72,Math.ceil(Math.sqrt(count*12)));
  for(let cols=Math.ceil(Math.sqrt(.7*count));cols<=max;cols++){
    let hits=0,cost=0;
    for(const probe of points){
      const match=fit(probe,cols);
      if(match){hits++;cost+=match.d;}
    }
    choices.push({cols,hits,cost});
  }
  choices.sort((a,b)=>b.hits-a.hits || a.cost-b.cost || Math.abs(a.cols-normal)-Math.abs(b.cols-normal));
  const cols=choices[0]?.cols||normal;
  building.floorColumns=cols;
  // An old save can contain pins placed on both a wide and a narrow screen.
  // Reproject only misplaced points that have a plausible original cell.
  for(const probe of points){
    if(fit(probe,cols))continue;
    const matches=choices.map(q=>fit(probe,q.cols)).filter(Boolean).sort((a,b)=>a.d-b.d);
    if(!matches.length)continue;
    const target=cell(probe.i,cols);
    probe.point.x=target.x+matches[0].u*target.w;
    probe.point.y=target.y+matches[0].v*target.h;
  }
}
function roomBoundsPolygon(x,y,w,h) {
  return [{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
}
function setupIndoorFloor(building,cell,furniture) {
  if(!campusBlueprint() || !furniture || !furniture.pieces.length || state.floorOverview) {
    indoorStage=null;return;
  }
  const {pieces,width,height}=furniture;
  const {x,y,room}=cell;
  if(indoorStage?.building===building && indoorStage.room===room && indoorStage.furniture===furniture &&
      indoorStage.cell.x===x && indoorStage.cell.y===y && indoorStage.cell.width===cell.width && indoorStage.cell.height===cell.height)return;
  const sx=cell.width/width,sy=cell.height/height;
  const fixtures=pieces.map((p,i)=>{
    const l=x+sx*p.x,b=y+sy*p.y,w=sx*p.w,h=sy*p.h;
    return {id:p.id,index:i,x:l,y:b,w,h,key:p.id+"-"+pieces.slice(0,i).filter(q=>q.id===p.id).length};
  });
  const marginX=cell.width*.038,marginY=cell.height*.042;
  const border=roomBoundsPolygon(x+marginX,y+cell.height*.20,cell.width-2*marginX,cell.height*.8-marginY);
  const blocks=fixtures.map(k=>{
    const padX=Math.min(k.w*.025,cell.width*.015);
    return {p:roomBoundsPolygon(k.x-padX,k.y+k.h*.05,k.w+padX*2,k.h*.96)};
  });
  for(const wall of pieces.walls||[])blocks.push({p:roomBoundsPolygon(x+wall.x*sx,y+wall.y*sy,wall.w*sx,wall.h*sy)});
  const grid=createWalkingGrid({width:1000,height:1000,border,roads:[],waters:[],bridges:[],blocks});
  const center={x:x+cell.width/2,y:y+cell.height/2};
  const component=grid.region[grid.at(center)] || Array.from(grid.space.entries()).sort((a,b)=>b[1]-a[1])[0]?.[0];
  indoorStage=component?{building,room,cell,furniture,fixtures,grid,component}:null;
}
function visibleFloor(){
  if(!indoorStage || !isInsideBuildingView() || state.floorOverview)return null;
  const b=peekSelectedBuildingMemory();
  if(indoorStage.building!==b || (b.rooms.length && indoorStage.room!==getSelectedRoom()))return null;
  return indoorStage;
}
function indoorLanding(floor,point) {
  const {grid,component}=floor;
  const home=grid.at(point);
  if(grid.region[home]===component)return point;
  const closest=grid.near(point,component,450);
  return closest<0?null:grid.xy(closest);
}
function footOfProp(floor,part) {
  const {cell}=floor;
  // Stand by the side of a bed or desk, preferably toward the middle aisle.
  const x=part.x+part.w/2;
  const y=part.y+part.h;
  const {scaleX,scaleY}=getInteriorCanvasRect();
  const height=68*indoorFigureScale();
  const halfWidth=(height*.26+3)/scaleX;
  const dx=Math.max(cell.width*.044,halfWidth);
  const dy=cell.height*.085;
  const choices=[
    {x,y:y+dy},
    {x:part.x+part.w+dx,y:y-dy*.22},
    {x:part.x-dx,y:y-dy*.22},
    {x,y:part.y-dy*.48},
    {x,y:y+(height+6)/scaleY}
  ];
  const centerX=cell.x+cell.width*.5,centerY=cell.y+cell.height*.54;
  const scored=choices.map(p=>indoorLanding(floor,p)).filter(Boolean).map(p=>{
    // Small objects, especially a new fridge magnet, should remain visible
    // behind the character after the interaction closes.
    const coverX=Math.max(0,Math.min(p.x+halfWidth,part.x+part.w)-Math.max(p.x-halfWidth,part.x));
    const coverY=Math.max(0,Math.min(p.y,y)-Math.max(p.y-height/scaleY,part.y));
    const overlap=coverX*coverY/(part.w*part.h);
    return {
      pos:p,
      score:distance(p,{x,y:y-part.h*.42})*.5+Math.abs(p.x-centerX)*.48+
        Math.abs(p.y-centerY)*.52+(p.y<part.y?cell.height*.22:0)+overlap*cell.height*.62
    };
  });
  return scored.sort((a,b)=>a.score-b.score)[0]?.pos;
}
function sendInside(floor,destination,arrival=null,partKey="") {
  const {building,grid}=floor;
  const player=getInteriorPlayer(building);
  // A saved location can predate the furnishing or be behind a desk after
  // rotating the device. Step out to the nearest aisle on the next input only.
  const from=indoorLanding(floor,player);
  const target=indoorLanding(floor,destination);
  const path=from&&target&&campusRoute(grid,from,target);
  if(!path?.length){stopWalking();setGameNotice("这边有点挤，换条过道看看。");return;}
  Object.assign(player,from);
  state.movementKeys.clear();
  setMoveTarget(target);
  state.moveTargetPath=path;
  state.indoorPathFloor=floor;
  state.indoorDestinationKey=partKey;
  state.arrivalAction=arrival;
  startGameLoop();
  queueDraw();
}
function moveAroundFurniture(floor,dt) {
  const {grid,building,cell}=floor;
  if(state.moveTarget && state.indoorPathFloor!==floor) {
    // Replan when a rotation, the mobile drawer or an asset changes the set.
    const key=state.indoorDestinationKey;
    const part=key && floor.fixtures.find(p=>p.key===key);
    if(key&&!part){stopWalking();return false;}
    const dest=part?footOfProp(floor,part):state.moveTarget;
    if(!dest){stopWalking();return false;}
    return sendInside(floor,dest,state.arrivalAction,key);
  }
  const player=getInteriorPlayer(building);
  const start=indoorLanding(floor,player);
  if(!start){stopWalking();return false;}
  const auto=!!state.moveTarget&&!state.movementKeys.size;
  let point=start,arrived=false;
  const done=state.arrivalAction;
  const speed=(Number(state.gameData.player.walkSpeed)||DEFAULT_WALK_SPEED)*1.32;
  const sx=cell.width/1000,sy=cell.height/1000;
  if(auto) {
    let remain=speed*dt;
    while(remain>0.00001 && state.moveTargetPathIndex<state.moveTargetPath.length){
      const goal=getActiveMoveTargetPoint();
      const dx=goal.x-point.x,dy=goal.y-point.y,len=Math.hypot(dx/sx,dy/sy);
      if(len<=remain) {
        point=goal;remain-=len;
        state.moveTargetPathIndex++;
      }else{
        point={x:point.x+dx*remain/len,y:point.y+dy*remain/len};
        remain=0;
      }
    }
    if(!hasActiveMoveTargetPath()){arrived=true;clearMoveTarget();}
  } else {
    const v=getMovementVector();
    if(!v.x&&!v.y)return false;
    const dx=speed*dt*v.x*sx,dy=speed*dt*v.y*sy;
    for(const [u,w] of [[dx,dy],[dx,0],[0,dy]]){
      if(!u&&!w)continue;
      const p={x:start.x+u,y:start.y+w};
      if(grid.clear(start,p)){point=p;break;}
    }
  }
  const moved=distance(point,player)>.001;
  if(moved){
    stepFigure(player,point);
    building.interiorPlayer={x:point.x,y:point.y};
    markGameDirty({defer:true,keepExplorationCache:true});
  }
  const changed=updateNearbyGameContext();
  if(changed||arrived)renderGamePanel();
  queueDraw();
  if(arrived&&done)done();
  return moved||changed||!!state.moveTarget;
}
function focusSavedPin(floor,spot) {
  const room=floor.room;
  const original=room?.spots.find(s=>s.id===spot.id);
  if(!original || getSelectedRoom()!==room)return;
  // A historic pin may precede a new piece of furniture. The explicit
  // "walk here" action still has access to that pin, without moving the pin.
  Object.assign(getInteriorPlayer(),clampInteriorPoint(original));
  updateNearbyGameContext();
  selectInteriorInteraction("interiorSpot:"+room.id+":"+original.id);
}
function resumeSeatReturn(stage) {
  const request=state.seatReturn;
  if(!request || request.room!==stage.room || !stage.room)return;
  const part=stage.fixtures.find(q=>q.key===request.key);
  if(!part)return; // the placeholder room may still be waiting for its art
  queueMicrotask(()=>{
    if(request!==state.seatReturn || visibleFloor()!==stage)return;
    state.seatReturn=null;
    if(inputBlocked() || state.movementKeys.size || state.moveTarget)return;
    const point=footOfProp(stage,part);
    if(point)sendInside(stage,point,()=>setGameNotice("到啦，还是你常坐的地方。"),part.key);
  });
}
function drawFixtureAccents(ctx) {
  const stage=visibleFloor();
  if(!stage)return;
  resumeSeatReturn(stage);
  drawRoomDetails(ctx,stage);
  if(!showMapAnnotations())return;
  const choice=stage.fixtures.find(p=>[6,8,9,15,17,23,24,25,26,27,28,29,31,32,33].includes(p.id)) ||
    stage.fixtures.find(p=>[0,1,4,5,12,14,16,22,30].includes(p.id));
  if(!choice)return;
  const pt=interiorToScreen({x:choice.x+choice.w*.76,y:choice.y+choice.h*.3});
  ctx.save();
  ctx.translate(pt.x,pt.y);
  ctx.shadowColor="#9357147a";ctx.shadowBlur=4;
  ctx.strokeStyle="#fff2c0";ctx.lineWidth=1.4;ctx.fillStyle="#e59726";
  for(const [x,y,d] of [[0,0,8],[10,-8,4]]){
    ctx.beginPath();ctx.moveTo(x,y-d);
    for(const [dx,dy] of [[.28,-.28],[1,0],[.28,.28],[0,1],[-.28,.28],[-1,0],[-.28,-.28]])ctx.lineTo(x+dx*d,y+dy*d);
    ctx.closePath();ctx.stroke();ctx.fill();
  }
  ctx.restore();
}
const indoorObjects=[
  ["靠窗的床位","蓝色床帘拉开了一半。坐在床下的书桌前，抬头正好能看见树梢。"],
  ["绿帘下的书桌","桌上有只暖黄色的小台灯。把它扭向墙边，光刚好落在书上。"],
  ["小冰箱","门上有两枚磁铁。把喜欢的校园画片贴在这里，每天都能看见。"],
  ["资料柜","文件夹之间夹着本画册，翻到一半，书页间掉出一张小纸条。"],
  ["双屏工位","左边的屏幕留给代码，右边留给刚拍的照片。桌边的小盆栽又长了一片叶子。"],
  ["桌上的电脑","屏幕亮了，熟悉的桌面上有个叫「校园回忆录」的文件夹。"],
  ["无人机模型","旁边的屏幕上，校园缩成了一张俯瞰图。亮点标着我们楼下的位置。"],
  ["机柜","指示灯一闪一闪。每次来这里，都觉得它们在说悄悄话。"],
  ["显微镜","目镜旁放着一张手绘图，画的是一片银杏叶的纹路。"],
  ["实验台","夕光落在玻璃器皿上，白色台面映出一小道彩虹。"],
  ["讨论白板","图表旁画了只打哈欠的猫。有人给它添了一副眼镜。"],
  ["饮水机旁","接一杯水。绿萝的新叶已经够到窗台了。"],
  ["窗边的座位","椅子往后一拉，桌板底下露出一行铅笔字。「这个位置，下午四点最好。」"],
  ["书架","书脊一排排地站好。最薄的那本里夹着一片叶子。"],
  ["食堂的桌子","面前的座位刚好空着。坐下来，把今天的事慢慢讲给同桌听。"]
];
function normalizeNook(nook) {
  if(typeof nook?.building!=="string"||typeof nook.room!=="string"||typeof nook.key!=="string"||
    !/^(?:0|1|4|5|12|14|16|22|30)-\d{1,3}$/.test(nook.key))return null;
  return {building:nook.building.slice(0,200),room:nook.room.slice(0,200),key:nook.key};
}
function myPlace(room) {
  const nook=state.gameData.life.nook;
  return room && nook?.room===room.id && peekSelectedBuildingMemory()?.id===nook.building?nook.key:"";
}
function framedMagnet(room){
  return encounters.find(e=>e.zone===room?.magnet&&episodeFrame(e));
}
function inspectFurnishing(stage,part) {
  if(!isInsideBuildingView()||stage.building!==peekSelectedBuildingMemory())return;
  stopWalking();
  if(!stage.room && !stage.building.rooms.length){
    // The first tap has already walked the player to this exact furnishing.
    // Recording the room must not teleport them back to the spawn point.
    const at={...getInteriorPlayer(stage.building)};
    addRoomToSelectedBuilding();
    Object.assign(getInteriorPlayer(stage.building),at);
    updateNearbyGameContext();markGameDirty({defer:true,keepExplorationCache:true});
  }
  const room=stage.room||getSelectedRoom();
  if(!room)return;
  if(getSelectedRoom()!==room)return;
  if(activityInRoom(room)?.id===part.id)return openRecess();
  const id=part.id,[title,description]=indoorObjects[id]||venueObjects[id-15];
  const seat=[0,1,4,5,12,14,16,22,30].includes(id);
  const favorite=myPlace(room)===part.key;
  const magnet=id===2,fly=id===6||id===28,computer=id===4||id===5||id===19;
  const directions=fly||id===17||id===21;
  const shots=magnet?availableScenes().filter(e=>episodeFrame(e)):[];
  const pinned=framedMagnet(room);
  let dlg=byId("fixtureDialog");
  if(!dlg){
    dlg=document.createElement("dialog");dlg.className="field-dialog";dlg.id="fixtureDialog";
    dlg.setAttribute("aria-labelledby","fixtureName");
    document.body.append(dlg);
    dlg.onclose=()=>{if(!dlg.open){dlg.replaceChildren();dlg.onclick=null;}};
  }
  const objectToken=id>=15&&id<27?`<i class="gear-icon venue-icon" aria-hidden="true" style="background-position:${(id-15)%4*100/3}% ${Math.floor((id-15)/4)*50}%"></i>`:id<12?`<i class="gear-icon" aria-hidden="true" style="background-position:${id%4*100/3}% ${Math.floor(id/4)*50}%"></i>`:
    `<i class="desk-print">${ink(id===13?"book":id===14?"people":"pencil")}</i>`;
  const choice=(op,text,icon,secondary=false)=>`<button type="button" class="mem-button ${secondary?"text":"main wide"}" data-fixture="${op}">${ink(icon)}${escapeHtml(text)}</button>`;
  const pinList=shots.map(e=>`<button type="button" class="magnet" data-fixture="${e.zone}" aria-label="贴上${e.title}" aria-pressed="${pinned===e}"><canvas width="144" height="144"></canvas></button>`).join("");
  const old=state.gameData.life.nook;
  const current=state.gameData;
  dlg.innerHTML=`<div class="field-head"><div><small>${escapeHtml(getRoomDisplayName(room))}</small>
    <h2 id="fixtureName">${title}</h2></div><button type="button" class="bare modal-x" data-fixture="close" aria-label="关闭">${ink("close")}</button></div>
    <div class="config-body">
    ${fly?'<canvas id="droneShot" width="840" height="540"></canvas>':objectToken}
    <p>${description}</p>
    ${seat?choice("favorite",favorite?"取消常用座位":old?"把常用座位换到这里":"记作常用座位","pin"):''}
    ${seat?'<small>每所学校可以记一个。在「旅程 → 回访」里能回到座位旁。</small>':""}
    ${magnet&&shots.length?`<div class="magnet-options">${pinList}</div><small>点画片贴在冰箱上，不会动到真实照片。</small>`:""}
    ${magnet&&pinned?choice("unpin","取下冰箱贴","minus",true):""}
    ${magnet||id===3?choice("frames",shots.length?"翻开画册":"去看看校园偶遇","camera",!!shots.length):""}
    ${computer?choice("places","打开回忆录","book",true):""}
    ${!computer&&!seat&&!magnet&&id!==3?choice(directions?"routes":"speak",directions?"看看附近能去哪儿":"和"+roomGuide(stage.building).name+"聊聊",directions?"trail":"chat"):""}
    </div>`;
  if(fly)showCampusFromAbove(byId("droneShot"));
  if(shots.length)void fieldArt().then(img=>{
    for(const canvas of dlg.querySelectorAll(".magnet canvas")){
      const e=shots.find(q=>q.zone===canvas.parentElement.dataset.fixture);
      if(e)paintCloseUp(canvas,img,e,episodeFrame(e));
    }
  }).catch(()=>{});
  dlg.onclick=event=>{
    const op=event.target.closest("button[data-fixture]")?.dataset.fixture;
    if(!op)return;
    dlg.close();
    if(state.gameData!==current || getSelectedRoom()!==room || op==="close")return;
    if(["places","frames","routes"].includes(op))return showJourney(op);
    if(op==="speak")return meetSomeone();
    if(op==="favorite"){
      current.life.nook=favorite?null:{building:stage.building.id,room:room.id,key:part.key};
      setGameNotice(favorite?"已取消常用座位":"常用座位已记在「回访」里");
    }else if(magnet && (op==="unpin" || shots.some(e=>e.zone===op))){
      room.magnet=op==="unpin"?"":op;
      room.updatedAt=new Date().toISOString();
      setGameNotice(op==="unpin"?"画片还在手记里":"画片贴好了");
    }else return;
    markGameDirty({keepExplorationCache:true});
    queueDraw();
  };
  if(!dlg.open)dlg.showModal();
}
function showCampusFromAbove(canvas) {
  const src=timeScene()||state.mapImage;
  const g=canvas.getContext("2d");
  const {x,y}=state.gameData.player;
  const w=Math.min(src.width,1470),h=w*canvas.height/canvas.width;
  const l=clamp(x-w/2,0,src.width-w),t=clamp(y-h/2,0,src.height-h);
  underCampus(g,{x:-l*canvas.width/w,y:-t*canvas.height/h,scale:canvas.width/w},canvas.width,canvas.height);
  g.drawImage(src,l,t,w,h,0,0,canvas.width,canvas.height);
  const a=(x-l)*canvas.width/w,b=(y-t)*canvas.height/h;
  g.lineWidth=5;g.strokeStyle="#fff7db";g.fillStyle="#c74717";
  g.beginPath();g.arc(a,b,14,0,Math.PI*2);g.fill();g.stroke();
  rounded(g,a-68,b-72,136,42,19,"#143d34e0");
  g.fillStyle="white";g.textAlign="center";g.font="bold 23px Microsoft YaHei,sans-serif";g.fillText("你在这里",a,b-42);
}
function drawRoomDetails(g,stage) {
  const nook=myPlace(stage.room),frame=framedMagnet(stage.room);
  for (const p of stage.fixtures) {
    const a=interiorToScreen({x:p.x+p.w*.5,y:p.y+p.h*.4});
    if(frame&&p.id===2){
      const img=actorArt("./assets/field-notes.webp");
      if(!img)continue;
      const size=Math.min(p.w*getInteriorCanvasRect().scaleX*.66,59);
      g.save();
      g.translate(a.x,a.y);g.rotate(.12);
      g.shadowColor="#63290944";g.shadowBlur=3;
      g.fillStyle="white";g.fillRect(-size*.55,-size*.54,size*1.1,size*1.22);
      drawCloseUp(g,img,frame,episodeFrame(frame),-size/2,-size/2,size);
      g.fillStyle="#c15b36";g.beginPath();g.arc(0,-size*.47,size*.105,0,Math.PI*2);g.fill();g.restore();
    }
    if(p.key!==nook)continue;
    const q=interiorToScreen({x:p.x+p.w*.50,y:p.y+p.h*.75});
    g.save();
    g.translate(q.x,q.y);
    g.fillStyle="#177462";g.strokeStyle="#fff7df";g.lineWidth=2;
    g.beginPath();g.arc(0,0,12,0,2*Math.PI);g.fill();g.stroke();
    g.fillStyle="#fff0a2";g.beginPath();g.moveTo(-5,-6);g.lineTo(5,-6);g.lineTo(5,7);g.lineTo(0,3);g.lineTo(-5,7);g.closePath();g.fill();g.restore();
  }
}
