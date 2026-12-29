// Shared shapes are used both on the campus plan and in the playable scenes.
// Court coordinates run in the direction of play, from one end to the other.
const venueObjects=[
  ["吧台","刚磨好的咖啡豆还留着香气。小黑板上用粉笔画了两朵桂花。"],
  ["窗边小桌","椅背搭着一件薄外套。翻过书页，桌上刚好落下一小块阳光。"],
  ["服务台","有人把一张手绘路标压在玻璃板下。点开旅程，就能挑一处走过去。"],
  ["储物柜","小小的柜门上贴着好几张褪了色的社团贴纸。"],
  ["快递柜","纸箱上用马克笔画了一只打瞌睡的小猫。"],
  ["自动售货机","最后一排还有一瓶橘子汽水。按下去，咚的一声。"],
  ["路牌","沿着箭头，下一站去哪儿呢？"],
  ["场边长椅","有人把背包和书放在这里。旁边刚好留了一个位置。"],
  ["篮球架","挑一颗顺手的球，去篮下投一投。"],
  ["羽球包","两副拍子和三只羽毛球。最上面那只刚刚换过羽毛。"],
  ["救生椅","哨子挂在椅背上，泳池里的光在救生圈上晃来晃去。"],
  ["天文望远镜","镜筒旁夹着一张观星笔记。拉开封套，看看里面画着什么。"],
  ["食堂窗口","蒸笼一揭开，白雾里飘来新鲜的面香。"],
  ["校舍模型","玻璃里藏着一栋小楼。仔细看，连门口的台阶都一层不少。"],
  ["写生画架","画了一半的湖边风景，湖心还有一处空白。"],
  ["礼堂座椅","红色靠背轻轻一响。灯一暗，四周就安静下来了。"],
  ["钢琴","琴盖上压着一张排练表，角落画了一只竖着耳朵的猫。"],
  ["洗衣机","桶里咕噜咕噜地转着。隔壁的篮子里有一排叠好的毛巾。"],
  ["网球筐","昨天捡回来的网球整整齐齐，都被画上了笑脸。"],
  ["乒乓球台","一只白球从桌面滚过。要不要约个球友切磋一局？"],
  ["哑铃架","一排哑铃按重量排好，小的在上，大的在下。"]
];
const venueRows={
  basketball:"basketball",badminton:"badminton",tennis:"tennis",swim:"pool",gym:"track",football:"football"
};
function sceneTime(){
  return campusBlueprint()?campusTime():{hour:"day",season:"autumn"};
}
function scenePaint(g) {
  function rect(x,y,w,h,color,r=0){
    if(!r){g.fillStyle=color;g.fillRect(x,y,w,h);}
    else rounded(g,x,y,w,h,r,color);
  }
  function path(points,color,width=0) {
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke();}
    else {g.fillStyle=color;g.closePath();g.fill();}
  }
  function oval(x,y,w,h,color,outline=0) {
    g.beginPath();g.ellipse(x,y,Math.max(.01,w),Math.max(.01,h),0,0,Math.PI*2);
    if(outline){g.lineWidth=outline;g.strokeStyle=color;g.stroke();}
    else {g.fillStyle=color;g.fill();}
  }
  function gradient(y,z,...colors) {
    const fill=g.createLinearGradient(0,y,0,z);
    colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));return fill;
  }
  function glow(x,y,r,shade,falloff="#fff4c000") {
    const a=g.createRadialGradient(x,y,0,x,y,r);
    a.addColorStop(0,shade);a.addColorStop(1,falloff);rect(x-r,y-r,r*2,r*2,a);
  }
  return {rect,path,oval,gradient,glow};
}

function paintPlayingSurface(g,kind,x,y,width,height,small=false,vertical=height>width) {
  const {rect,path,oval,gradient}=scenePaint(g);
  const basket=kind==="basketball",shuttle=kind==="badminton",pitch=kind==="football";
  const line=small?2.9:1.35,white=small?"#fff9dc":"#fffef0";
  const strip=(x,y,u,v,c=white,b=line)=>path([[x,y],[u,v]],c,b);
  const frame=(x,y,w,h,c=white,b=line)=>{
    g.strokeStyle=c;g.lineWidth=b;g.strokeRect(x,y,w,h);
  };
  const W=280,H=150;
  g.save();g.translate(x+width*.5,y+height*.5);
  if(vertical)g.rotate(Math.PI/2);
  g.scale((vertical?height:width)/W,(vertical?width:height)/H);
  g.translate(-W/2,-H/2);g.lineCap="round";g.lineJoin="round";
  rect(0,0,W,H,pitch?"#72b567":basket?"#548f9c":shuttle?"#318f7d":"#468bb4");
  if(pitch)for(let i=0;i<14;i+=2)rect(i*20,0,20,H,"#ccef8a55");
  else {
    rect(0,0,W,H,gradient(0,H,"#163a4525","#fffbe216","#25413506"));
    if(!small)for(let k=0;k<900;k++){
      rect((k*67.3)%279.5,(k*k*13.81+7)%149.5,.24+k%6/15,.32,k%2?"#fffceb26":"#11414724");
    }
  }
  frame(0,0,W,H);
  if(pitch || basket) {
    if(basket){
      oval(140,75,18,18,"#ea9c63");
      oval(140,75,16,16,"#da8051");
    }
    strip(140,0,140,150);oval(140,75,pitch?23:18,pitch?23:18,white,line);
    for(let i=0;i<2;i++){
      g.save();if(i){g.translate(280,0);g.scale(-1,1);}
      if(basket){
        rect(0,50.5,58,49,"#d87550");rect(0,50.5,58,24,"#ffb37939");frame(0,50.5,58,49);
        oval(58,75,18,18,white,line);
        g.strokeStyle=white;g.lineWidth=line;
        g.beginPath();g.moveTo(0,8);g.lineTo(22,8);g.bezierCurveTo(103,19,103,131,22,142);g.lineTo(0,142);g.stroke();
        if(!small){
          for(let n=0;n<4;n++)for(const d of [-1,1])strip(13+n*10,75+24.5*d,13+n*10,75+27*d);
          g.beginPath();g.arc(16,75,12.5,-Math.PI/2,Math.PI/2);g.stroke();
          strip(12,66,12,84,white,2);
        }
        if(small){strip(7,64,7,86,white,5);oval(13,75,5,5,"#ffc542");}
      } else {
        frame(0,29,42,92);frame(0,53,15,44);
        g.beginPath();g.arc(29,75,21,-.89,.89);g.stroke();
        oval(29,75,1.5,1.5,white);rect(-5,62,6,26,"#ffffff8c");frame(-5,62,6,26);
        if(!small)for(let j=66;j<87;j+=4)strip(-5,j,0,j,"#eff7e9",.7);
      }
      g.restore();
    }
  }else{
    const boundary=shuttle?11:18;
    const a=shuttle?99:65;
    frame(0,boundary,W,H-2*boundary);
    strip(a,boundary,a,H-boundary);strip(W-a,boundary,W-a,H-boundary);
    if(shuttle){
      for(const d of [17,W-17])strip(d,0,d,H);
      strip(0,75,a,75);strip(W-a,75,W,75);
    }else{
      strip(a,75,W-a,75);strip(0,75,3,75);strip(W-3,75,W,75);
    }
    // A narrow woven net reads even at the overview scale.
    if(small){
      strip(141,-2,141,152,"#193d4b",5);strip(138,-2,138,152,white,2.3);
    } else {
      const tint=shuttle?"#0e4e4999":"#18334999";
      for(let a=0;a<=1;a+=.021)strip(140-3*a,-6-a*1.5,140-3*a,156-a*1.5,tint,.7);
      for(let b=-5;b<156;b+=2.5)strip(136,b-1.4,141,b,tint,.69);
      strip(135.6,-7,135.6,154.5,white,1.7);
      for(const q of [-5,155]){
        oval(142,q,6,3,"#102d423d");
        strip(137,q-2,142,q,"#152f47",4.1);oval(136.5,q-2,2.2,2.2,"#eecc7b");
      }
    }
  }
  g.restore();
}

// Fit the markings to the actual orientation of a survey polygon. Leave the
// outline and walkability alone, even when it contains several adjacent courts.
function paintMapCourt(g,court) {
  const kind=({篮球场:"basketball",羽毛球场:"badminton",网球场:"tennis",足球场:"football"})[court.name];
  if(!kind)return false;
  const {p,box}=court;
  const cx=box.x+box.w/2,cy=box.y+box.h/2;
  let theta=0,length=0;
  p.forEach((q,i)=>{
    const r=p[(i+1)%p.length],d=Math.hypot(q.x-r.x,q.y-r.y);
    if(d>length){theta=Math.atan2(r.y-q.y,r.x-q.x);length=d;}
  });
  const cs=Math.cos(theta),sn=Math.sin(theta);
  const w=Math.max(...p.map(v=>Math.abs((v.x-cx)*cs+(v.y-cy)*sn)))*2;
  const h=Math.max(...p.map(v=>Math.abs((v.y-cy)*cs-(v.x-cx)*sn)))*2;
  if(!w||!h)return false;
  g.save();traceShape(g,p);g.clip();
  g.translate(cx,cy);g.rotate(theta);
  g.fillStyle={basketball:"#cd7150",badminton:"#d5a266",tennis:"#4f9878",football:"#74b56b"}[kind];
  g.fillRect(-w/2,-h/2,w,h);
  const count=kind!=="football" && w/h>.82 && w/h<1.46?2:1;
  const gap=Math.min(5,Math.min(w/count,h)*.09);
  for(let i=0;i<count;i++){
    const slice=w/count;
    paintPlayingSurface(g,kind,-w/2+i*slice+gap,-h/2+gap,slice-gap*2,h-gap*2,true);
  }
  g.restore();return true;
}
// Draw the item and calculate its hit target together. Ids 0–14 originally
// belonged to the first set of rooms. Existing seat keys stay valid.
function pendingProp(g,x,y,w,h) {
  // The hit area and seat key exist before decode, even on a cold return.
  const {rect,gradient}=scenePaint(g);
  rect(x-w*.5,y-h,w,h,gradient(y-h,y,"#faf3e562","#baa7838a"),Math.min(7,h*.15));
  rect(x-w*.4,y-h*.82,w*.8,2,"#fffcf3bb",1);
}
function makeVenuePainter(g,pieces,art) {
  const {oval}=scenePaint(g);
  const prop=(set,k,id,x,y,size,rw=.9,rh=.87,flip=false)=>{
    const sheet=art[set];
    if(!sheet?.naturalWidth){
      if(id!==null)pieces.push({id,x:x-size*rw/2,y:y-size*rh,w:size*rw,h:size*rh});
      return pendingProp(g,x,y,size*rw,size*rh);
    }
    const W=sheet.naturalWidth/4,H=sheet.naturalHeight/3;
    const bleed=set==="study" && k<4?3:0;
    const skip=set==="study" && k>=4 && k<8?5:0;
    const padding={study:[-3,4,6,-2,36,27,33,29,21,39,23,31],venue:[19,23,24,19,32,20,20,40,24,33,10,17]};
    const inset=padding[set]?.[k]??4;
    g.save();g.translate(x,y);if(flip)g.scale(-1,1);
    oval(1,-size*.054,size*rw*.54,size*.075,"#19393322");
    oval(1,-size*.052,size*rw*.44,size*.049,"#48311420");
    g.shadowColor="#27383028";g.shadowOffsetY=2;g.shadowBlur=4;
    g.drawImage(sheet,(k%4)*W+1,Math.floor(k/4)*H+1+skip,W-2,H-2-skip+bleed,-size/2,-size+size*inset/H,size,size);
    g.restore();
    if(id!==null)pieces.push({id,x:x-size*rw/2,y:y-size*rh,w:size*rw,h:size*rh});
  };
  const object=(k,x,y,size,flip)=>prop("venue",k,15+k,x,y,size,
    [.90,.84,.87,.77,.91,.62,.76,.93,.79,.89,.62,.72][k],
    [.93,.75,.68,.89,.79,.87,.94,.57,.73,.66,.95,.89][k],flip);
  const study=(k,x,y,size,flip)=>prop("study",k,[12,12,13,null,12,27,14,28,29,30,31,32][k],x,y,size,
    [.79,.9,.84,.60,.88,.9,.94,.88,.75,.88,.86,.9][k],
    [.89,.75,.91,.9,.74,.81,.73,.85,.87,.71,.83,.87][k],flip);
  const gear=(k,x,y,size,flip)=>prop("room",k,k,x,y,size,[1,1,.58,.79,.96,.96,1,.65,.97,.97,.91,.83][k],k===4||k===5?.84:1,flip);
  return {prop,object,study,gear};
}
function paintHoop(g,x,y,side,size) {
  g.save();g.translate(x,y);g.scale(size*side,size);
  const {rect,path,oval}=scenePaint(g);
  oval(-2,2,19,5,"#273c4734");rect(-12,-3,17,6,"#184e61",2);
  rect(-8,-32,7,31,"#346c7f",1);rect(-6,-32,2,29,"#88b7c6");
  path([[-4,-21],[9,-28],[9,-24],[-4,-16]],"#265676");
  rect(0,-46,12,37,"#38637c",2);rect(1,-45,9,34,"#f9fff0",2);rect(3,-40,5,24,"#addbe3",1);
  rect(6,-31,9,3,"#b75b2a",1);
  path([[11,-28],[22,-28],[20,-18],[14,-18]],"#f8ffff90");
  for(let i=0;i<=3;i++){
    path([[11+i*3.6,-28],[14+i*2,-18]],"#fffcea",.9);
    path([[11+i*3.6,-28],[20-i*2,-18]],"#fffcea",.65);
  }
  oval(16.5,-28,6,3,"#ae3f24",2.2);oval(16.5,-29,6,3,"#ff9754",1.5);
  g.restore();
}
function paintPool(g,w,h,pieces,painter) {
  const {rect,path,gradient,glow}=scenePaint(g);
  const wall=h*.134,bottom=h*.443,left=w*.08,right=w*.92;
  rect(0,0,w,h,"#e6eee9");
  for(let y=0;y<h;y+=16)for(let x=0;x<w;x+=16)rect(x,y,15.3,15.3,(x+y)%48?"#c9ddda":"#d6e7df");
  campusVista(g,0,0,w,wall);
  for(let x=0;x<w;x+=w/7){rect(x,0,5,wall,"#e9efe9");rect(x+5,0,1,wall,"#85a4af");}
  rect(0,wall-6,w,8,"#3c788b");rect(0,wall-9,w,4,"#fffef3");
  const top=wall+8,lane=(bottom-top)/5;
  rect(left-7,top-7,right-left+14,bottom-top+15,"#8baeb4",4);
  rect(left-6,top-6,right-left+12,bottom-top+12,"#fffee9",4);
  rect(left,top,right-left,bottom-top,gradient(top,bottom,"#3394b0","#6ddadb","#27b5cf"));
  for(let i=0;i<5;i++){
    const y=top+i*lane;
    rect(left+7,y+lane*.5,right-left-14,1.8,"#29699470");
    for(const x of [left+8,right-10])rect(x,y+lane*.25,2,lane*.56,"#1d718d");
    for(let x=left+1;i&&x<right-1;x+=5){
      rect(x,y+1,4.9,2.8,"#2c789672",1);
      rect(x,y-1,4.9,2.7,Math.floor(x/5)%2?"#fff7dc":i%2?"#dc5e41":"#f6ba32",1);
    }
    rect(left-12,y+lane*.5-4,12,12,"#336b83",1);
    rect(left-13,y+lane*.5-8,13,12,"#f8f6df",1);
    rect(left-12,y+lane*.5-7,11,9,"#618ead",1);
    g.fillStyle="white";g.textAlign="center";g.font="bold 7px sans-serif";g.fillText(i+1,left-6.5,y+lane*.5);
  }
  for(let j=0;j<150;j++){
    const x=left+1+(j*11.9)%(right-left-15),y=top+3+(j*j*13.9)%(bottom-top-6);
    path([[x,y],[x+3,y-.86],[x+9,y+.17],[x+13,y-.2]],"#fbffff60",.8);
  }
  for(const x of [w*.23,w*.75]){
    for(const dx of [0,12]) {
      g.beginPath();g.moveTo(x+dx,bottom+8);g.quadraticCurveTo(x+dx-3,bottom-10,x+dx+5,bottom-6);
      g.lineTo(x+dx+5,bottom+1);g.strokeStyle="#3d7e93";g.lineWidth=3.5;g.stroke();
      g.strokeStyle="#f2fcfc";g.lineWidth=1.6;g.stroke();
    }
    rect(x+5,bottom-2,12,1.5,"#f7ffff");
  }
  pieces.walls=[{x:left,y:top,w:right-left,h:bottom-top}];
  for(let i=0;i<4;i++){
    const x=w*(.26+.155*i);rect(x,h*.814,w*.127,h*.092,"#66939b",4);rect(x,h*.804,w*.127,h*.089,"#73adb0",4);
    for(let j=0;j<5;j++)rect(x+5,h*.814+4*j,w*.127-10,.81,"#b6dfc9");
  }
  painter.object(10,w*.105,h*.594,Math.min(105,w*.24));
  painter.object(3,w*.88,h*.79,Math.min(w*.20,h*.22));
  painter.object(7,w*.235,h*.87,Math.min(w*.28,125));
  glow(w*.44,h*.28,h*.39,"#fffce036");
}
function sportsSurround(g,w,h,top,foot,kind,gym) {
  const {rect,path,gradient}=scenePaint(g);
  const track=kind==="track"||kind==="football",warm=kind==="basketball";
  const ground=track?"#7fb772":warm?"#cd7958":kind==="tennis"?"#4d9c80":"#68a59c";
  rect(0,0,w,h,ground);
  const roomH=h-top-foot;
  if(gym){
    for(let i=0;i<h;i+=9)for(let j=-1;j<w/70;j++){
      const x=j*70+(i%5)*12;
      rect(x,i,69.6,8.7,["#deb683","#efce96","#e7bd88"][Math.abs(i+j)%3]);
      rect(x,i,69,.6,"#fff7dc9e");
    }
  }
  campusVista(g,0,0,w,top);
  if(!gym){
    rect(0,top*.46,w,top*.54,"#244e5384");
    for(let x=0;x<=w+top*.6;x+=9)for(let i of [-1,1]){
      path([[x,top*.46],[x+top*.52*i,top]],"#c8eee569",.68);
    }
    rect(0,top*.45,w,2.5,"#37685f");
    rect(0,top-3,w,4,"#e9ddc0");
    for(let i=0;i<=9;i++)rect(i*w/9-1.5,top*.4,3,top*.6,"#285955");
  }else{
    for(let x=0;x<w;x+=w/8)rect(x,0,5,top,"#feffea");
    rect(0,top-6,w,7,"#41727a");
  }
  rect(0,top,w,roomH*.25,gradient(top,top+roomH*.25,"#123a4836","#33435200"));
  if(track){
    for(let i=0;i<5;i++){
      g.strokeStyle=i%2?"#d9714d":"#de7957";g.lineWidth=8;
      g.beginPath();g.roundRect(4+7*i,top+5+7*i,w-8-14*i,roomH-10-14*i,Math.max(10,roomH*.36-7*i));g.stroke();
      g.strokeStyle="#f6c39d";g.lineWidth=.81;g.stroke();
    }
    for(let x=w*.46;x<=w*.59;x+=9)rect(x,top+2,1,33,"#fff7e8");
  }
  const trim=track?"#abb57b":gym?"#d7ac76":"#f1ca99";
  rect(0,h-foot+1,w,foot,trim);
  for(let i=0;i<w;i+=21)rect(i,h-foot+1,1,foot,"#7d542c20");
  rect(0,h-foot,w,3,"#ffefce");rect(0,h-foot+3,w,1.2,"#6344213b");
}
function paintSportsVenue(g,w,h,theme,pieces,art) {
  const kind=venueRows[theme],{rect,oval,path,glow}=scenePaint(g);
  const painter=makeVenuePainter(g,pieces,art);
  const {hour}=sceneTime(),gym=/体育馆|综合馆|训练馆|羽毛球馆/.test(getStructureRegionById(peekSelectedBuildingMemory()?.id)?.name);
  const night=hour==="night";
  if(kind==="pool")paintPool(g,w,h,pieces,painter);
  else {
    const track=kind==="track" || kind==="football",warm=kind==="basketball";
    const top=Math.min(h*.16,80),foot=Math.min(h*.113,64);
    const roomH=h-top-foot;
    sportsSurround(g,w,h,top,foot,kind,gym);
    const spanX=track?w-108:w*.83,spanY=track?roomH-86:roomH*.81;
    const vertical=spanY>spanX*1.11 && !track;
    const fieldW=vertical?Math.min(spanX,spanY*.65):spanX;
    const fieldH=vertical?spanY:Math.min(spanY,spanX*.64);
    const x=(w-fieldW)/2,y=top+(roomH-fieldH)*.5;
    paintPlayingSurface(g,track?"football":kind,x,y,fieldW,fieldH,false,vertical);
    if(kind==="badminton"||kind==="tennis"){
      pieces.walls=[vertical?{x:x-6,y:y+fieldH*.5-8,w:fieldW+12,h:10}:
        {x:x+fieldW*.5-8,y:y-6,w:10,h:fieldH+12}];
    }
    if(warm){
      for(const side of [1,-1]){
        const X=vertical?w/2:side>0?x-5:x+fieldW+5;
        const Y=vertical?y+(side>0?1:fieldH):y+fieldH*.5;
        if(vertical){
          g.save();g.translate(X,Y);g.rotate(Math.PI/2);paintHoop(g,0,0,side,1);g.restore();
        }else paintHoop(g,X,Y,side,1.13);
        pieces.push({id:23,x:X-(vertical?0:17),y:Y-(vertical?16:43),w:vertical?43:34,h:vertical?32:49});
      }
    }
    if(kind==="tennis"){
      const bx=w*.878,by=top+9;
      rect(bx-17,by-3,34,6,"#315863",2);
      for(const d of [-13,13])rect(bx+d-1.3,by-17,2.6,20,"#f8f0c7");
      for(let j=0;j<20;j++){
        const tx=bx-14+(j%5)*7+(j%3-1)*.7,ty=by-10-5*Math.floor(j/5);
        oval(tx,ty,4.1,4.1,"#768532");oval(tx,ty-.7,3.7,3.7,"#e8f451");
        path([[tx-2,ty-3],[tx,ty],[tx-1,ty+2]],"#fffce9",.7);
      }
      rect(bx-21,by-18,42,14,"#244e5c75",2);rect(bx-21,by-19,42,2,"#e3f5ed");
      for(let j=0;j<9;j++)rect(bx-20+j*5,by-18,.8,14,"#def8e4");
      pieces.push({id:33,x:bx-22,y:by-32,w:44,h:37});
    }else if(warm || kind==="badminton")painter.object(warm?8:9,w*.881,top+20,Math.min(w*.175,top+15));
    else painter.object(6,w*.875,top+7,top*.93);
    painter.object(7,w*.151,top+17,Math.min(w*.178,79));
    painter.object(5,w*.097,h-5,Math.min(71,foot*1.51));
    painter.object(7,w*.29,h-6,Math.min(89,foot*1.76));
    if(!gym)for(let tx=w*.48;tx<w;tx+=33){
      const artId=sceneTime().season==="winter"?8:sceneTime().season==="autumn"?6:1;
      if(landscapeArt.naturalWidth)figureFrame(g,landscapeArt,4,4,artId%4,Math.floor(artId/4),tx,h+23,53+Math.sin(tx)*6);
    }
  }
  if(hour!=="day"){
    rect(0,0,w,h,night?"#122a576b":hour==="dawn"?"#ffad5e30":"#bd594530");
    const lamp="#fff6c488";
    for(const i of [.31,.69]){
      const x=w*i;
      rect(x-12,4,24,5,"#fdf4b9",1);glow(x,7,40,lamp);
      glow(x,h*.4,Math.min(h*.55,w*.39),"#fff1a848");
    }
  }
}
// Original, stylised views out of the windows. These are visual cues, not
// sightline reconstructions. The time and season are shared with the map.
function campusVista(g,x,y,w,h,view="campus") {
  const {hour,season}=sceneTime();
  const night=hour==="night",lit=night||hour==="dusk";
  const district=districtForSite(peekSelectedBuildingMemory()?.id)||currentDistrict();
  const old=district?.key==="east",jimei=district?.key==="jimei",west=district?.key==="west";
  const water=view==="lake" || view==="library" && (west || jimei || district?.key==="gaoxin");
  const {rect,path,oval,gradient,glow}=scenePaint(g);
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
  const sky={
    night:["#1a305a","#325180","#946f84"],dusk:["#7289b2","#ffb183","#ffdda8"],
    dawn:["#9bbde2","#f8c5b2","#ffecbc"],day:season==="winter"?["#94b5d3","#c1dae4","#fffef5"]:["#74c2e4","#b7e1ee","#ffebbb"]
  }[hour];
  rect(0,0,w,h,gradient(0,h,...sky));
  const sx=w*(night?.7:hour==="dawn"?.25:.78),sy=h*(night?.22:lit?.44:.21);
  glow(sx,sy,h*.48,night?"#fffcdd57":"#fff6be95");
  oval(sx,sy,h*.099,h*.099,night?"#fffae1":"#fff8d5");
  if(night)for(let i=0;i<36;i++)oval((i*43.71)%w,(i*i*9.73)%(h*.57),.34+i%4*.17,.7,"#ffffd4cd");
  else for(let i=0;i<9;i++){
    const dx=(i*79+12)%w,dy=h*(.12+(i%3)*.09);
    oval(dx,dy,h*.19,h*.023,"#fffef191");oval(dx+4,dy-1,h*.128,h*.039,"#fffef177");
  }
  const baseline=water?.66:.79;
  if(!water){
    const lawn=night?"#223b50":jimei?"#82ab7a":({spring:"#99bd72",summer:"#70b675",autumn:"#b5c078",winter:"#bbcfc7"})[season];
    rect(0,h*.76,w,h*.24,gradient(h*.76,h,lawn,night?"#274960":"#aed1a3"));
    rect(0,h*.886,w,h*.056,night?"#577186":"#d6cdb0");
    rect(0,h*.89,w,1,night?"#8c95a0":"#eee5c4");
  }
  for(let i=0;i<24;i++) {
    const X=i*w/22,Y=h*(baseline-.065-.061*Math.cos(i*1.75));
    oval(X,Y,w*.11,h*.14,night?"#274467":jimei?"#6bada2":"#83b1a1");
  }
  // Alternating red brick, ribbon windows and a distant campus skyline.
  for(let i=0;i<5;i++){
    const bx=(i*.219-.03)*w,by=h*(.4+.05*Math.sin(i*2)+(old?.04:0));
    const bw=w*(.16+.035*Math.sin(i*7)),bh=h*baseline-by;
    const warm=old||jimei || i===2;
    rect(bx,by,bw,bh,night?"#243956":warm?"#cc8061":"#dfdac5");
    rect(bx+bw*.78,by,bw*.22,bh,night?"#182846":"#67595538");
    if(old||jimei)path([[bx-2,by],[bx+bw*.18,by-h*.045],[bx+bw*.82,by-h*.045],[bx+bw+2,by]],night?"#242a40":"#99524b");
    else rect(bx-1,by-1,bw+2,3,night?"#5a6682":"#fff2d2");
    for(let j=1;j<=3;j++)for(let k=0;k<6;k++){
      const light=lit&&(k+i*j)%3!==1;
      rect(bx+(k+.61)*bw/7,by+bh*(j-.47)*.29,bw*(old?.083:.117),bh*.146,light?"#ffe49d":night?"#304368":"#6594a0");
    }
  }
  const tree=(id,tx,ty,size)=>{
    if(landscapeArt.naturalWidth)figureFrame(g,landscapeArt,4,4,id%4,Math.floor(id/4),tx,ty,size);
    else oval(tx,ty-size*.39,size*.37,size*.4,old?"#e7ad55":"#72ad68");
  };
  const leaves=jimei?[10,1,0,10]:{spring:[4,1,0,4],winter:[8,9,8,2],autumn:[5,0,5,6],summer:[0,1,7,0]}[season];
  for(let i=0;i<20;i++)tree(leaves[i%4],w*i/19,h*baseline+4,h*(.13+.11*Math.sin(i*3.7)**2));
  if(water){
    const Y=h*baseline;
    rect(0,Y,w,h-Y,gradient(Y,h,...(night?["#214565","#417597"]:lit?["#a8969a","#92bbb6"]:["#5ca2a6","#8eced3"])));
    for(let j=0;j<80;j++){
      const X=(j*37.58)%w;
      rect(X,Y+(j*j*15.82)%(h-Y),3+j%13,.55,Math.abs(X-sx)<25?"#ffeab99a":"#effff85c");
    }
    const cx=w*.47;
    g.strokeStyle=night?"#c2b69e":"#f1e1c3";g.lineWidth=h*.04;
    g.beginPath();g.moveTo(cx-w*.15,Y+3);g.quadraticCurveTo(cx,Y-h*.22,cx+w*.15,Y+3);g.stroke();
  }
  tree(jimei?10:leaves[0],w*.01,h*1.18,h*.98);
  tree(jimei?10:west?7:leaves[3],w*.98,h*1.11,h*.89);
  if(lit)rect(0,0,w,h,night?"#1729494b":"#f6793736");
  if(season==="winter"&&!jimei)for(let i=0;i<70;i++)oval(i*53.77%w,i*i*2.91%h,.82,.82,"#fffef5d8");
  g.restore();
}
function wideWindow(g,x,y,w,h,view="campus",framed=true){
  const {rect,path}=scenePaint(g);
  rect(x-5,y-5,w+10,h+12,"#557b7890",3);
  rect(x-4,y-4,w+8,h+8,"#faf7e8",2);
  campusVista(g,x,y,w,h,view);
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  const n=Math.max(3,Math.round(w/56));
  for(let j=0;j<n;j++){
    const X=x+w*j/n;
    path([[X+11,y],[X+27,y],[X-9,y+h],[X-25,y+h]],"#fffde829");
    if(j>0){
      rect(X-1.9,y,3.8,h,framed?"#fffeec":"#34616b");
      rect(X+1.2,y,.8,h,"#243e4d54");
    }
  }
  if(framed)rect(x,y+h*.22,w,2.4,"#fffdf0");
  g.restore();
  rect(x-7,y+h+2,w+14,5,framed?"#d6aa78":"#758d94",2);
  rect(x-7,y+h,w+14,3,"#fffdf1",1.5);
}
const furnishedScenes=new Set(["library","teaching","archive","arts","hall","music","museum","canteen","cafe",
  "observatory","reception","clinic","lockers","laundry","market","lobby","lounge","garden","gymRoom","tableTennis"]);
function placeFloor(g,w,h,wall,material="oak"){
  const {rect,gradient,oval}=scenePaint(g);
  const tones={
    oak:["#f8e1b8","#f3d9ab","#ebc99e","#f0d6a9","#efd0a0"],
    gray:["#e3e5e0","#e7e8e0","#dee3de","#edece6","#e4e6df"],
    clay:["#f0d3ac","#ecd6bd","#f6dfc2","#eacda8","#edd7bb"],
    teal:["#ccdeda","#d1e1dc","#d8e8e1","#cde0e1","#c7dbdc"],
    dark:["#9c6750","#a87457","#ad7b59","#ac7356","#b87a51"]
  }[material];
  const wood=material==="oak"||material==="dark";
  const height=wood?12:32,width=wood?89:32;
  const under=wood?"#755742":"#99adb4";
  rect(0,0,w,h,under);
  for(let i=0;i<(h-wall)/height;i++)for(let j=-1;j<w/width;j++){
    const x=j*width+(wood?i%4*22:0),y=wall+height*i;
    const index=Math.abs(Math.floor(Math.sin((i*31+2)*(j+19))*14101));
    rect(x+.18,y,width-.33,height-.37,tones[index%5]);
    rect(x+.25,y+.11,width-.5,.65,"#fffeef90");
    if(wood)for(let k=0;k<3;k++){
      rect(x+(index+k*37)%48+1,y+1+(index*k+7)%10,8+(index+k*43)%32,.46,"#a36a3e20");
      if(k===1 && index%4===2)oval(x+23+index%40,y+8,3.5,.61,"#aa725223");
    }
  }
  rect(0,wall,w,22,gradient(wall,wall+22,"#43332636","#65504200"));
  rect(0,h-5,w,5,under);
  for(const x of [0,w-5])rect(x,0,5,h,"#49402f63");
}
function ceilingLights(g,w,h,wall,theme){
  const {rect,oval,path,gradient,glow}=scenePaint(g);
  const {hour}=sceneTime(),night=hour==="night",dusk=hour==="dusk";
  const cool=theme==="clinic"||theme==="lockers"||theme==="reception";
  if(night||dusk){
    rect(0,0,w,h,night?"#15244957":"#a94f371e");
    if(theme!=="observatory")for(const a of [.28,.72]){
      const x=w*a;
      const shade=gradient(wall*.37,h*.74,night?"#ffeea87e":"#ffdc8d68","#ffdd8300");
      path([[x-12,wall*.43],[x+12,wall*.43],[x+90,h*.78],[x-90,h*.78]],shade);
      glow(x,h*.5,Math.min(135,h*.37),cool?"#defff962":"#ffefae55");
    }
  }
  if(theme!=="hall"&&theme!=="observatory")for(const a of [.28,.72]){
    const x=w*a;
    const y=wall*.27;
    rect(x-1,0,1.5,y,"#374647");
    rect(x-7,0,14,3,"#486963",1);
    oval(x,y+3,5,5,"#ffe8a1");oval(x,y+2,3,3,"#fffde2");
    path([[x-4,y-5],[x+4,y-5],[x+12,y+4],[x-12,y+4]],cool?"#fffaf1":"#3c6b63");
    rect(x-12,y+3,24,2,"#f2b565",1);
    if(night||dusk)glow(x,y+4,34,"#fff3a9ef");
  }
  const shade=g.createRadialGradient(w/2,h*.53,Math.min(w,h)*.21,w/2,h*.53,Math.hypot(w,h)*.54);
  shade.addColorStop(0,"#35231100");shade.addColorStop(1,"#28152731");
  rect(0,0,w,h,shade);
}
function placeSun(g,w,h,top,span=.38){
  const {gradient,path,oval}=scenePaint(g);
  const {hour}=sceneTime();
  if(hour==="night")return;
  const base=hour==="dusk"?"#ffce777a":hour==="dawn"?"#ffe4a16f":"#fff9ce86";
  const shine=gradient(top,h*.87,base,"#ffefaa08");
  const dx=(hour==="dawn"?1:-1)*(hour==="day"?.18:.27)*w;
  for(let i=0;i<4;i++){
    const x=w*((1-span)*.5+i*span*.25),s=w*span*.227;
    path([[x,top],[x+s,top],[x+dx+s+6,h*.87],[x+dx-2,h*.87]],shine);
  }
  for(let n=0;n<36;n++){
    const y=(n*19.2%93)/100;
    oval(w*(.382+(n*n*3.8%21)/100)+dx*y,top+h*y*.54,.26+n%3*.22,.3+(n%3)*.19,"#fffcebc4");
  }
}
function sceneCarpet(g,x,y,w,h,tone="#608e80"){
  const {rect,path}=scenePaint(g);
  rect(x+1,y+3,w,h,"#563d3236",9);rect(x,y,w,h,tone,9);
  for(const inset of [4,7]){
    g.beginPath();g.roundRect(x+inset,y+inset,w-inset*2,h-inset*2,6);
    g.strokeStyle="#fae9bb99";g.lineWidth=inset===4?1:.55;g.stroke();
  }
  for(let i=1;i<=5;i++)for(let j=1;j<=3;j++){
    const X=x+w*i/6,Y=y+h*j/4;
    path([[X-2,Y],[X,Y-2],[X+2,Y],[X,Y+2]],"#faf5d141");
  }
}
function decorateRoom(g,w,h,theme,pieces,art) {
  if(theme==="garden")return gardenVenue(g,w,h,pieces,art);
  const {rect,oval,path,gradient}=scenePaint(g);
  const {study,object,gear}=makeVenuePainter(g,pieces,art);
  const b=peekSelectedBuildingMemory(),zone=districtForSite(b?.id)?.key;
  const old=zone==="east",jimei=zone==="jimei";
  const wall=Math.min(h*.25,123),cx=w*.5;
  const tall=h/w>1.02;
  const rest=theme==="cafe",archive=theme==="archive";
  const cool=["canteen","clinic","laundry","lockers"].includes(theme);
  const university=theme==="library"||archive;
  const wood=rest||university||theme==="lounge"||theme==="music"||theme==="arts"||theme==="teaching"&&old;
  const dark=theme==="observatory"||theme==="hall";
  const trim=dark?"#344662":cool?"#448d8b":old?"#876648":"#588780";
  placeFloor(g,w,h,wall,dark?"dark":cool?"teal":wood?"oak":jimei?"clay":"gray");
  rect(0,0,w,wall,dark?"#303958":gradient(0,wall,old?"#f7edda":"#fffdf1",cool?"#c1dad3":wood?"#e6d7bc":"#d1dedf"));
  if(wood)for(let i=0;i<w;i+=12)rect(i,wall*.58,11,wall*.42,"#be917549");
  rect(0,wall-7,w,7,trim);rect(0,wall-8,w,2,"#fffdeb");rect(0,0,w,5,trim);
  for(const x of [0,w-5])rect(x,0,5,h,trim);
  const pane=(x,width,view="campus")=>wideWindow(g,x,wall*.137,width,wall*.687,view,old||rest||!university);
  const accent=(x,y,sz)=>study(3,x,y,sz);
  const low=h-(tall?57:19),upper=wall+18;
  const desk=Math.min(w*.273,h*.28,145);
  const ground=Math.min(w*.29,128);
  if(university){
    const modern=!old&&!archive;
    pane(modern?w*.224:w*.26,modern?w*.552:w*.48,"library");
    const size=Math.min(desk*1.03,wall+9);
    study(2,w*.128,wall+10,size);study(2,w*.872,wall+10,size,true);
    if(old){
      for(const side of [-1,1]){
        const x=cx+w*.228*side;
        path([[x-9,8],[x+12,8],[x+4,wall*.6],[x+12,wall-6],[x-12,wall-6]],"#447b6d");
        path([[x,10],[x-3,wall*.78]],"#88ac82",2);rect(x-7,wall*.67,14,3,"#d6af55",1);
      }
    }
    if(!modern||jimei)sceneCarpet(g,w*.285,h*.39,w*.43,h*.32,archive?"#967761":jimei?"#487c91":"#538675");
    if(modern){
      const width=Math.min(ground*.82,w*.24);
      for(const x of [w*.32,w*.68])rect(x-5,wall-5,10,7,"#755945",2);
      rect(cx-width*.53,wall+4,width*1.06,7,"#9bb4a5",3);
      for(let i=0;i<7;i++)oval(cx+width*(i-3)/7,wall-1,10.2,7.3,["#93ac69","#577f67","#aec980"][i%3]);
      for(const dx of [-1,1]){
        rect(cx+dx*width*.5-1,wall,2,10,"#d5c89e");
        rect(cx+dx*width*.5-6,wall-8,12,8,"#f5b95b",3);
      }
    }
    placeSun(g,w,h,wall+2,.45);
    const Y=tall?h*.50:h*.61;
    const frame=archive?0:old?0:1;
    study(frame,w*.155,Y,desk);
    study(frame,w*.845,Y,desk,true);
    if(tall){
      if(archive){study(7,w*.16,low,ground);gear(3,w*.84,low,ground*.9);}
      else {study(2,w*.15,low,ground*.94,true);study(2,w*.85,low,ground*.94);}
      accent(w*.31,low+12,61);
    }else{
      accent(w*.06,low,64);accent(w*.938,low,66);
      if(archive)study(7,cx,low+4,78);
      if(w>610)study(frame,cx,low,90);
    }
    if(archive && tall)study(7,cx,wall+22,71);
  }else if(rest){
    const lake=/学术交流空间/.test(getStructureRegionById(b?.id)?.name);
    pane(w*.064,w*.872,lake?"lake":"campus");
    for(const x of [w*.08,w*.92])accent(x,wall+19,wall*.84);
    placeSun(g,w,h,wall,.66);
    sceneCarpet(g,w*.32,h*.46,w*.36,h*.23,zone==="west"?"#5e938c":"#af7252");
    object(0,w*.19,wall+56,Math.min(h*.36,w*.31));
    if(lake)study(2,w*.84,wall+42,Math.min(desk*.97,wall));
    else object(1,w*.816,wall+31,desk*.88,true);
    object(1,w*.185,low,ground*1.06);
    object(1,w*.815,low,ground*1.06,true);
    if(tall){accent(w*.087,h*.61,68);object(5,w*.89,h*.582,67);}
    else if(w>580)accent(w*.945,h*.627,67);
  }else if(theme==="lounge"){
    pane(w*.254,w*.492);
    placeSun(g,w,h,wall,.47);
    sceneCarpet(g,w*.262,h*.397,w*.476,h*.331,"#678c81");
    study(2,w*.124,wall+23,Math.min(desk,wall+12));
    gear(11,w*.859,wall+16,Math.min(desk*.79,wall));
    const Y=tall?h*.549:h*.706;
    object(1,w*.166,Y,desk*.985);object(7,w*.856,Y-18,desk*.95,true);
    accent(w*.92,low,67);
    if(tall)gear(3,w*.184,low,desk*.78);
    else accent(w*.067,low,53);
  }else if(theme==="teaching"){
    const board=w*.537,left=(w-board)/2;
    for(const x of [w*.042,w*.81])pane(x,w*.146);
    rect(left-3,11,board+6,wall-18,"#526965",3);
    rect(left,14,board,wall-25,old?"#265751":"#3d6665",1);
    const W=board*.5;
    rect(cx-1,14,3,wall-26,"#89a69e");
    rect(cx-1,14,W,wall-25,"#f4f6e8");
    rect(cx+5,18,W-11,wall-35,"#deeadf");
    for(let j=0;j<4;j++){
      rect(left+13,29+j*9,W*(j%2?.48:.69),1.35,"#fff6dbcb");
      rect(left+20+W*.47,29+j*9,5,1.35,"#ffe49e");
    }
    path([[cx+15,26],[cx+15,wall-23],[cx+W-19,wall-23]],"#4d7567",1.55);
    for(let j=0;j<2;j++){
      g.strokeStyle=j?"#338e8c":"#d9834d";g.lineWidth=2;
      g.beginPath();g.moveTo(cx+16,wall-29-j*12);
      g.bezierCurveTo(cx+W*.4,wall-32-j*15,cx+W*.64,24+j*17,cx+W-22,24+j*8);g.stroke();
    }
    rect(left-6,wall-9,board+12,4,"#a77951",1.5);rect(left+43,wall-14,17,6,"#d29561",1);
    const size=Math.min(ground,w*.261);
    const upperRow=h*(tall?.482:.535);
    study(4,w*.16,upperRow,size);study(4,w*.84,upperRow,size,true);
    study(4,w*.16,low,size);study(4,w*.84,low,size,true);
    if(tall){study(4,w*.16,h*.681,size);study(4,w*.84,h*.681,size,true);}
    accent(w*.052,wall+13,51);
    rect(cx-39,wall-12,78,33,"#a8784f",3);rect(cx-31,wall-4,62,19,"#c28f60",2);
    rect(cx-44,wall-15,88,11,"#eac389",3);
    rect(cx-11,wall-24,26,15,"#738385",1.5);rect(cx-9,wall-22,22,11,"#c7dee3");
    pieces.push({id:10,x:cx-44,y:wall-25,w:88,h:48});
  }else if(theme==="canteen"){
    for(const x of [w*.047,w*.775])pane(x,w*.178);
    const s=Math.min(w*.239,wall*1.19);
    for(const i of [-1,0,1])study(5,cx+s*.97*i,upper,s,i===1);
    const size=Math.min(132,w*.265,h*.286);
    for(const a of [.164,.836])study(6,w*a,h*(tall?.526:.626),size,a>.5);
    for(const a of [.164,.836])study(6,w*a,low+6,size,a>.5);
    if(tall)gear(11,w*.074,wall+61,53);
    else accent(cx,h*.94,51);
  }else if(theme==="observatory" || theme==="hall"){
    stageRoom(g,w,h,wall,theme,pieces,art,low);
  }else{
    publicRoom(g,w,h,wall,theme,pieces,art,low);
  }
  ceilingLights(g,w,h,wall,theme);
}
function publicRoom(g,w,h,wall,theme,pieces,art,low) {
  const {rect,oval,path}=scenePaint(g);
  const {object,study,gear}=makeVenuePainter(g,pieces,art);
  const size=Math.min(groundSize(w,h),w*.276);
  const tall=h/w>1.02;
  const clinic=theme==="clinic",locker=["laundry","lockers"].includes(theme);
  const service=["reception","lobby","market"].includes(theme);
  const gallery=theme==="museum"||theme==="arts";
  const paneW=clinic?w*.312:gallery?w*.365:w*.422;
  const cx=w*.5;
  wideWindow(g,cx-paneW/2,wall*.134,paneW,wall*.683);
  if(clinic){
    const x=w*.183,y=wall*.52;
    oval(x+1,y+2,21,21,"#698a8145");oval(x,y,21,21,"#fffefa");
    rect(x-4,y-13,8,26,"#4da589",1);rect(x-13,y-4,26,8,"#4da589",1);
    rect(w*.725,wall*.2,w*.21,wall*.51,"#e5eeea",3);
    rect(w*.734,wall*.24,w*.19,wall*.43,"#509893",2);
    for(let i=0;i<3;i++)rect(w*.755,wall*(.34+i*.085),w*(.118-i*.018),1.6,"#eef6e6");
    object(2,w*.21,wall+45,size*1.21);
    gear(11,w*.886,wall+34,size*.811);
    for(const a of [.18,.82])object(7,w*a,low,size*1.11,a>.5);
    study(3,w*.067,tall?h*.607:wall+21,60);
  }else if(locker){
    for(let j=0;j<2;j++){
      const x=w*(j?.86:.14);
      object(3,x,wall+18,size);
      if(tall)object(3,x,h*.54,size*.97);
    }
    if(theme==="laundry"){
      for(const a of [.16,.84])study(11,w*a,low,size);
    }else{
      object(7,w*.21,low,size*1.1);object(5,w*.86,low,size*.881);
    }
    sceneCarpet(g,w*.37,h*.62,w*.26,h*.18,"#69a3a3");
  }else if(service){
    placeSun(g,w,h,wall);
    const market=theme==="market";
    if(!market)gear(10,w*.14,wall+22,size*.84);
    else object(5,w*.131,wall+30,size);
    study(3,w*.862,wall+13,wall*.93);
    object(2,cx,wall+39,size*1.144);
    object(7,w*.177,low,size*1.12);
    if(market)study(2,w*.84,low,size);
    else object(4,w*.837,low,size);
    if(tall){study(3,w*.12,h*.613,67);gear(11,w*.91,h*.53,61);}
  }else if(theme==="gymRoom" || theme==="tableTennis"){
    object(3,w*.14,wall+11,size*.98);object(5,w*.85,wall+14,size*.81);
    if(theme==="tableTennis"){
      for(const x of [w*.16,w*.84]) {
        const y=h*.623;
        oval(x+1,y+20,50,7,"#28475427");
        for(const dx of [-40,40])rect(x+dx-2,y-19,4,38,"#425668",1);
        rect(x-49,y-49,98,54,"#ecf1d9",2);rect(x-47,y-47,94,49,"#4486a0",1);
        rect(x-47,y-23,94,1,"#f0eee1");rect(x-1.7,y-52,3,56,"#224659");
        rect(x-3,y-52,2,56,"#fdf3d3");
        oval(x+25,y-33,6,7,"#bd4e38");path([[x+27,y-30],[x+32,y-21]],"#e2ab6b",3);
        oval(x+14,y-34,2.1,2.1,"#fffdec");
        pieces.push({id:34,x:x-49,y:y-51,w:98,h:71});
      }
    }else{
      for(const a of [.147,.853]){
        const x=w*a,y=h*.58;
        for(let i=0;i<3;i++){
          rect(x-40,y+16*i,80,6,"#436778",2);
          for(const dx of [-24,0,24]){
            rect(x+dx-8,y-6+16*i,16,3,"#617173",1);
            for(const d of [-1,1])rect(x+dx+6*d-2,y-11+16*i,5,13,i===1?"#de9852":"#263c4f",1);
          }
        }
        pieces.push({id:35,x:x-40,y:y-12,w:80,h:51});
      }
    }
    object(7,w*.29,low+3,size*.85);
  }else if(gallery){
    for(const x of [w*.15,w*.85])study(theme==="arts"?8:7,x,wall+32,size);
    study(8,w*.16,low,size*1.09,true);
    study(7,w*.835,low,size*1.12);
    sceneCarpet(g,w*.30,h*.405,w*.4,h*.29,"#749793");
    if(tall){study(3,w*.90,h*.55,85);object(7,w*.145,h*.553,size*.915);}
  }else if(theme==="music"){
    study(10,w*.168,wall+43,size*1.16);
    study(2,w*.861,wall+25,size*.987);
    sceneCarpet(g,w*.26,h*.415,w*.48,h*.31,"#7c858b");
    study(9,w*.19,low,size);study(9,w*.81,low,size);
  }
}
function groundSize(w,h){return Math.min(w*.30,h*.30,134);}
function stageRoom(g,w,h,wall,theme,pieces,art,low) {
  const {rect,oval,path,gradient,glow}=scenePaint(g);
  const {object,study,gear}=makeVenuePainter(g,pieces,art);
  const cx=w*.5,s=Math.min(w*.293,h*.29,142);
  if(theme==="hall"){
    rect(0,0,w,wall+12,gradient(0,wall,"#442039","#73383c"));
    for(let i=0;i<w;i+=16)rect(i,0,7,wall,"#330c242e");
    rect(0,wall,w,22,"#b68660");rect(0,wall,w,3,"#efc688");rect(0,wall+14,w,8,"#724237");
    rect(w*.26,7,w*.48,wall-18,"#e3eee4",3);
    campusVista(g,w*.27,11,w*.46,wall-27,"lake");
    for(const a of [.12,.88]){
      rect(w*a-4,9,8,7,"#e9d383",2);
      path([[w*a-4,15],[w*a+4,15],[w*a+55,wall],[w*a-55,wall]],"#ffda6d44");
    }
    sceneCarpet(g,w*.359,wall+22,w*.282,h-wall-25,"#9c4845");
    for(const a of [.174,.826]){
      study(9,w*a,h*.625,s*.99);study(9,w*a,low+7,s);
    }
  }else{
    const {hour}=sceneTime();
    const night=hour==="night";
    const ciel=h*.352;
    if(night){
      rect(0,0,w,ciel+3,gradient(0,ciel,"#11243d","#324369","#796176"));
      for(let i=0;i<120;i++)oval((23+i*33.51)%w,(i*i*.735)%ciel,.37+i%3*.22,.76,"#fffdd3cf");
      const mx=w*.759,my=ciel*.386;
      glow(mx,my,36,"#fff0b738");
      oval(mx,my,13,13,"#ffe9aa");oval(mx+4,my-3,12.1,12.1,"#2d3e5c");
      for(let i=0;i<12;i++){
        const X=i*w/12,Y=ciel*(.837+Math.sin(i*7)*.063);
        rect(X,Y,w*.086,ciel-Y,"#1c3247");
        for(let k=0;k<3;k++)rect(X+4+k*6,Y+4,2.8,3.6,(k+i)%3?"#777b77":"#ebcb7c");
      }
    }else campusVista(g,0,0,w,ciel+4);
    // A daytime exhibition chart keeps the activity available at every hour.
    for(const k of [0,.145,.32,.68,.855,1]){
      rect(k*w-4,0,8,ciel,"#445469");rect(k*w-2,0,4,ciel,"#98aab8");rect(k*w-2,0,1,ciel,"#e2ede7");
    }
    g.strokeStyle=night?"#6d7b92":"#688088";g.lineWidth=6;
    g.beginPath();g.moveTo(0,ciel*.47);g.quadraticCurveTo(cx,-ciel*.31,w,ciel*.47);g.stroke();
    g.strokeStyle="#e7eee4";g.lineWidth=1.4;g.stroke();
    const chartW=Math.min(w*.288,151),chartH=chartW*.472;
    const chartY=ciel*.452;
    if(!night){
      for(const dx of [-.36,.36])rect(cx+chartW*dx,0,1.5,chartY,"#354e58");
      rect(cx-chartW/2-3,chartY-chartH/2-2,chartW+6,chartH+6,"#44515d",3);
      rect(cx-chartW/2-1,chartY-chartH/2-1,chartW+2,chartH+2,"#ebd4a2",2);
      rect(cx-chartW/2,chartY-chartH/2,chartW,chartH,gradient(0,ciel,"#162945","#35576b"),2);
      for(let i=0;i<55;i++)oval(cx+chartW*((i*.638)%1-.5),chartY+chartH*((i*i*.713)%1-.5),.42,.47,"#bde2fcad");
    }
    const north=[[0,4],[18,-4],[34,1],[48,11],[52,27],[80,24],[85,4],[48,11]];
    const stars=north.map(([x,y])=>[cx+(x-43)*chartW/108,chartY+(y-11)*chartW/108]);
    path(stars,"#fbe4aaad",.86);
    for(const [X,Y] of stars){glow(X,Y,7,"#ffd789b0");oval(X,Y,1.55,1.55,"#fff6bf");}
    rect(0,ciel,w,h*.101,"#394661");
    rect(0,h*.35,w,7,"#67738a");
    rect(0,h*.368,w,24,"#394661");rect(0,h*.371,w,3,"#db9664");
    object(11,w*.23,h*.482,s*1.21);gear(5,w*.844,h*.46,s*.935);
    study(0,w*.142,low,s*.891);gear(3,w*.854,low,s*.845);
    sceneCarpet(g,w*.343,h*.668,w*.314,h*.215,"#485376");
  }
}
function gardenVenue(g,w,h,pieces,art){
  const {rect,oval,path,gradient,glow}=scenePaint(g);
  const {object}=makeVenuePainter(g,pieces,art);
  const {hour,season}=sceneTime();
  const name=getStructureRegionById(peekSelectedBuildingMemory()?.id)?.name || "";
  const grove=/蜂巢山|中庭|四合院/.test(name),plaza=/广场/.test(name);
  const south=districtForSite(peekSelectedBuildingMemory()?.id)?.key==="jimei";
  const gate=/郭沫若/.test(name),west=/严济慈/.test(name);
  const cx=w*.5,high=h*.205;
  const night=hour==="night",lit=night||hour==="dusk";
  const color=south?"#87b66b":({spring:"#a9cf7c",summer:"#7ab568",autumn:"#b6bf63",winter:"#bfcbbe"})[season];
  rect(0,0,w,h,color);
  const tree=(k,x,y,H)=>{
    oval(x+3,y,H*.45,H*.104,"#2c442630");
    if(landscapeArt.naturalWidth)figureFrame(g,landscapeArt,4,4,k%4,Math.floor(k/4),x,y+H*.06,H);
    else oval(x,y-H*.38,H*.43,H*.41,"#417d56");
  };
  const base=south?10:({spring:4,summer:7,autumn:5,winter:8})[season];
  const shrubs=south?11:12;
  const hedge=(x,y,W)=>{
    for(let i=0;i<4;i++)tree(shrubs,x+W*i/4,y+(i%2)*3,W*.35);
  };
  campusVista(g,0,0,w,high+7,west||south?"lake":"campus");
  const stripe=plaza?"#ad7758":"#bca48d",pale=plaza?"#e8d7b7":"#f6e3bb";
  for(let i=0;i<260;i++){
    const X=(i*91.811)%w,Y=high+5+((i*i*47.375)%(h-high));
    oval(X,Y,1.2+i%4,1.6,i%5===0?"#fff0ba70":"#314c1f1e");
  }
  const width=plaza?w*.72:w*.34;
  g.save();
  g.beginPath();g.rect(cx-width/2,high,width,h-high);g.rect(0,h*.414,w,h*.251);
  g.rect(0,high-6,w,17);g.clip();
  rect(0,high-6,w,h,pale);
  for(let y=high-7;y<h;y+=15){
    for(let x=-32+(Math.floor(y/15)%2)*16;x<w;x+=32){
      rect(x,y,31.3,14.3,((x+y)%5)>2?"#fff7de63":"#af7e5414");
      rect(x,y,31.3,.5,"#a8724c54");
    }
  }
  g.restore();
  for(const x of [cx-width/2+3,cx+width/2-5])for(const [y,v] of [[high,h*.414-high],[h*.665,h*.335]])rect(x,y,2,v,stripe);
  for(const y of [h*.414,h*.665])for(const a of [0,cx+width/2])rect(a,y,cx-width/2,2,stripe);
  if(plaza){
    const r=Math.min(w*.21,112,h*.215),Y=h*.545;
    oval(cx,Y,r,r*.82,"#ad765276",2.6);oval(cx,Y,r-7,r*.82-7,"#ad765271",1.4);
    for(let i=0;i<12;i++){
      const t=Math.PI*i/6;
      oval(cx+Math.sin(t)*(r-3.6),Y+Math.cos(t)*(.82*r-3.6),2.1,2,"#ae654b9a");
    }
    const y=high+4;
    for(let i=4;i>=0;i--){
      rect(cx-18-5*i,y+5*i,36+10*i,9,"#94806c",2);
      rect(cx-18-5*i,y+5*i,36+10*i,5,"#f5e3c0",1.3);
    }
    if(gate||west){
      rect(cx-15,y-15,30,22,"#605b54",2);rect(cx-13,y-12,26,14,"#948372",1.75);
      rect(cx-17,y-18,34,5,"#d8c9ab",1.4);
      g.save();g.translate(cx,y-17);g.scale(1.26,1.26);drawScholarBronze(g,0,0);g.restore();
    }else{
      // Abstract open-book motif for the plaza by the library.
      for(const d of [-1,1]){
        g.save();g.translate(cx,y);g.scale(d,1);
        path([[0,0],[1,-34],[32,-50],[20,-12]],"#b14f38");
        path([[1,-3],[6,-33],[33,-49],[24,-24]],"#ef8845");
        path([[6,-5],[16,-24],[40,-29],[30,-14]],"#deae54");g.restore();
      }
      oval(cx,y-48,7,7,"#ffd787");
    }
    pieces.walls=[{x:cx-38,y:y-8,w:76,h:36}];
  }else{
    for(let i=0;i<=5;i++){
      rect(cx-width*.5,high+i*4,width,4,"#a48c67");rect(cx-width*.5,high+i*4,width,2.8,"#f7ecd1");
    }
  }
  for(const d of [-1,1]){
    const x=cx+d*w*.428;
    tree(base,x,high+10,Math.min(128,high+19));
    if(grove)tree(base===5?6:1,cx+d*w*.249,high+17,high*.97);
    hedge(x-w*.056,h*.396,w*.142);
    tree(13,cx+d*w*.33,high+14,Math.min(80,high*.85));
    hedge(x-w*.041,h*.926,w*.11);
    tree(south?10:base,x+d*4,h*.91,Math.min(w*.245,h*.26));
    if(lit)glow(cx+d*w*.33,high-49,38,"#ffe488df");
  }
  object(6,w*.836,h*.411,Math.min(w*.15,h*.184));
  object(7,plaza?w*.275:w*.196,h*.406,Math.min(w*.22,h*.211),true);
  object(7,w*.24,h*.82,Math.min(w*.256,h*.235));
  object(5,w*.744,h*.854,Math.min(77,h*.188));
  for(let i=0;i<48;i++){
    const X=(i*85.71)%w,Y=high+(i*i*27.3)%(h-high);
    if(Math.abs(X-cx)<.32*w)continue;
    oval(X,Y,2.1,.9,season==="autumn"?"#dc8c4dbb":season==="spring"?"#ffb8b6b3":"#fef9dd6b");
  }
  if(hour!=="day"){
    rect(0,0,w,h,night?"#152c5371":hour==="dawn"?"#febb6430":"#cc645131");
    if(lit)for(const d of [-1,1]){
      const x=cx+d*w*.33,y=high-42;
      glow(x,y,56,"#ffe78d96");glow(x,high+13,54,"#ffe79a53");
    }
  }
  rect(0,high,w,36,gradient(high,high+36,"#62492c22","#9b673100"));
}
