// Individual landmark details are painted into the existing roof projection.
// They never add regions or modify the campus projection, routes or save ids.
function landmarkRoof(g,b,c,lights) {
  const {w,h,x,y}=b.box,name=b.name||"";
  const high=c.key==="gaoxin",east=c.key==="east";
  const X=x,Y=y-b.roof;
  const {rect,oval,gradient,path}=scenePaint(g);
  const rl=(a,d,u,v,clr,r=1)=>rect(a*w,d*h,u*w,v*h,clr,r);
  const led=(a,d,k=2)=>lights.push({x:X+a,y:Y+d,w:k});
  const line=(a,d,u,v,clr,l=1)=>path([[a,d],[u,v]],clr,l);
  const grid=(x,y,W,H,n,m,paper="#fff5df")=>{
    rect(x+1.5,y+3,W,H,"#33444255",1);
    rect(x-1,y-1,W+2,H+2,paper,1.5);
    rect(x,y,W,H,gradient(y,y+H,"#426b80","#a3dbe0","#548ba2"));
    g.save();g.beginPath();g.rect(x,y,W,H);g.clip();
    for(let i=0;i<3;i++){
      const l=x+(i*.36+.08)*W;
      path([[l,y],[l+W*.17,y],[l+W*.17-H,y+H],[l-H,y+H]],"#ecfeff52");
    }
    for(let j=1;j<m;j++)rect(x,y+j*H/m,W,1.15,paper);
    for(let i=1;i<n;i++)rect(x+i*W/n,y,1.15,H,paper);
    g.restore();
  };
  const plane=(start,end,step,clr)=>{
    for(let i=start;i<end;i+=step)rect(i,0,1,h,clr);
  };
  const panel=(x,y,W,H)=>{
    rect(x+2,y+3,W,H,"#273a4140");rect(x,y,W,H,"#496571");
    for(let j=0;j<3;j++)for(let i=0;i<4;i++){
      rect(x+W*i/4+.6,y+H*j/3+.55,W/4-1.1,H/3-1,"#6c99a9");
      rect(x+W*i/4+1,y+H*j/3+.45,W/4-1.5,.8,"#b0d0d1");
    }
  };
  const planter=(x,y,W)=>{
    rect(x,y+2,W,8,"#97795a",1.8);rect(x,y,W,7,"#fcf3d0",1.5);
    for(let i=3;i<W;i+=3.3){
      oval(x+i,y+3,2.4,2.5,"#58815d");
      oval(x+i-.5,y+2,2.24,1.8,["#98b565","#abc35f","#86b35c"][Math.floor(i)%3]);
      if(i%8<3)oval(x+i,y+1,1.1,1.1,"#ffca8b");
    }
  };
  const curve=(a,b,c,d,e,f,color,thick)=>{
    g.strokeStyle=color;g.lineWidth=thick;g.beginPath();g.moveTo(a,b);g.quadraticCurveTo(c,d,e,f);g.stroke();
  };
  const arcade=(a,d,u,v,count,cl="#ffeccc")=>{
    rect(a,d,u,v,"#305b67");
    for(let j=0;j<count;j++){
      const b=u/count,p=a+j*b;
      rect(p,d,b*.19,v,cl);rect(p+b*.19,d+v*.19,b*.78,v*.77,"#6292a3");
      rect(p+b*.27,d+v*.21,b*.24,v*.72,"#a0c6c7");
      rect(p+b*.16,d+v*.69,b*.84,.95,"#e8efe1");
    }
    rect(a,d,u,v*.18,cl);rect(a,d+v-1,u,1,cl);
  };
  g.save();g.translate(X,Y);
  if(high && name==="图书教育中心A区"){
    // Window ribbons on an ivory rectangular volume above a red podium.
    rect(0,0,w,h,"#f9f2e6");plane(4,w,9,"#465c6436");
    rl(0,.78,1,.22,"#b04a37");plane(0,w,8,"#fff6de53");
    rl(.13,.11,.81,.76,"#593e3e4b",3);
    rl(.085,.04,.832,.758,"#b6c6bc",2);
    rl(.078,.036,.825,.75,"#fffcf0",2);
    rl(.129,.09,.723,.265,"#d7dcce");
    for(let i=1;i<9;i++)rect(.128*w+i*.08*w,.082*h,1.2,.286*h,"#f6f5e6");
    const A=w*.078,W=w*.825;
    rect(A,h*.313,W,h*.51,gradient(.32*h,.81*h,"#e8e9e3","#fff9e5","#ede1c8"));
    for(let j=0;j<4;j++){
      const u=A+W*(.156-j*.004),v=h*(.384+.101*j),s=W*.666;
      rect(u-1,v-1,s+2,5.5,"#d3d2c7");rect(u,v,s,3.3,"#335f71");
      rect(u+1,v+1,s-2,1,"#71a7ad");
      for(let i=0;i<7;i++){
        rect(u+i*s/7,v,.8,3.8,"#c0c4ba");
        if((2*i+j)%3)led(u+(i+.5)*s/7,v+2,2.75);
      }
    }
    for(const a of [.09,.872])for(let j=0;j<9;j++)rect(w*a,h*(.36+j*.047),2.3,1.6,"#a0aba7");
    rect(A,h*.30,W,3,"#fffbee");rect(A,h*.809,W,1.6,"#ada896");
    grid(.325*w,.84*h,w*.35,h*.144,5,2);
    planter(w*.09,h*.881,w*.18);planter(w*.728,h*.876,w*.171);
  }else if(high && /^图书教育中心/.test(name)){
    const right=name.endsWith("B区");
    rect(0,0,w,h,right?"#f8eee2":"#d78361");
    plane(3,w,6,right?"#98745a4a":"#f7cca282");
    rl(0,.72,1,.095,right?"#f6f0df":"#a96145");
    if(right){
      panel(.19*w,.22*h,w*.256,h*.278);panel(.46*w,.22*h,w*.256,h*.278);
      grid(w*.05,h*.58,w*.57,h*.21,8,2);
      planter(w*.737,h*.621,w*.178);
    }else{
      grid(.13*w,.22*h,w*.73,h*.45,12,3);
      for(let i=0;i<3;i++)planter(w*(.244+i*.19),h*.762,w*.151);
    }
  }else if(high && /信智大楼|学科楼/.test(name) && w>44 && h>17){
    rect(0,0,w,h,"#d6e1df");plane(0,w,8,"#fffff6d0");
    grid(.18*w,.27*h,w*.43,h*.25,7,1,"#fef7ea");
    panel(w*.674,h*.238,w*.181,h*.326);
    rect(0,h*.727,w,h*.128,"#c65f4b");rect(0,h*.727,w,2,"#f3eedf");
    if(h>45)planter(w*.19,h*.53,w*.27);
  }else if(east && name==="东区图书馆"){
    rect(0,0,w,h,"#f1dbc1");plane(0,w,6,"#fffdf477");
    for(const i of [.08,.65]){
      rl(i,.15,.274,.8,"#a55242",2);rl(i,.11,.26,.79,"#df7751",2);
      for(let k=0;k<9;k++)rect(w*(i+k*.028),h*.114,1.2,h*.758,"#fcb176");
      for(const a of [.24,.44,.65])rect(w*(i+.14),h*a,10,1.8,"#944336");
    }
    grid(w*.364,h*.096,w*.269,h*.533,6,4);
    rl(.352,.62,.292,.31,"#4c7481",1);arcade(w*.363,h*.70,w*.267,h*.222,5);
    rl(.32,.563,.36,.118,"#fff0d5",1);
    for(const i of [.327,.645])rl(i,.6,.03,.39,"#ebdac9");
  }else if(east && /^(第一教学楼|东区老图书馆|校史馆)/.test(name)){
    const base=name==="第一教学楼"?.21:.39;
    const y=h*base,x=w*.5;
    for(let i=0;i<2;i++){
      const shift=i===0?0:.6;
      path([[shift*w,y+h*.11],[w*(shift+.2),y-h*.13],[w*(shift+.399),y+h*.1]],"#f1a272");
      line(shift*w,y+h*.1,w*(shift+.39),y+h*.1,"#773b32",1.5);
    }
    rect(x-w*.109,y-h*.105,w*.22,h*.36,"#d68a5d",1.4);
    arcade(x-w*.085,y+h*.116,w*.17,h*.176,5);
    path([[x-w*.135,y+.11*h],[x,y-h*.096],[x+.132*w,y+h*.11]],"#fff0cf");
    path([[x-w*.091,y+.073*h],[x,y-h*.058],[x+.093*w,y+h*.073]],"#ba6343");
    oval(x,y+h*.033,4.2,4.2,"#ffe7a4");oval(x,y+h*.033,2.6,2.6,"#b98354");
    for(const a of [.126,.847])grid(w*a,h*(base-.044),w*.091,h*.094,3,1);
  }else{
    g.restore();
    return secondaryRoof(g,b,c,lights);
  }
  g.restore();return true;
}
function secondaryRoof(g,b,c,lights) {
  const {x,y,w,h}=b.box,top=y-b.roof;
  const n=b.name||"",old=c.key==="east";
  const {oval,rect,path,gradient}=scenePaint(g);
  const mark=(a,d,size=2.2)=>lights.push({x:x+a,y:top+d,w:size});
  const bow=(p,m,q,color,t)=>{
    g.strokeStyle=color;g.lineWidth=t;g.beginPath();g.moveTo(...p);g.quadraticCurveTo(...m,...q);g.stroke();
  };
  const rib=(x,y,W,H,light=false)=>{
    rect(x,y+2,W,H,"#516b72");rect(x,y,W,H,"#f0eee0");
    rect(x+2,y+2,W-4,H-4,gradient(y,y+H,"#305970","#8ec0c6","#c1e5e4","#6697a5"));
    for(let k=1;k<W/8;k++){
      rect(x+k*8,y,1.2,H,"#fffce8");
      if(light && k%2)mark(x+k*8-3.5,y+H*.5);
    }
    if(H>17)rect(x,y+H*.51,W,1.1,"#f8f4e6");
  };
  g.save();g.translate(x,top);
  if(c.key==="west"&&n==="学术交流空间"){
    // Lake terrace and the low, black-framed reading pavilion.
    rect(0,0,w,h,"#d39966");
    for(let i=0;i<18;i++)rect(0,i*3,w,1,"#ba7252");
    const X=w*.36,Y=h*.42;
    oval(X,Y,w*.305,h*.331,"#fff3db");
    for(let i=0;i<4;i++){
      const s=w*(.317-.041*i);
      oval(X-2,Y-2,s,s*.69,i%2?"#cecebc":"#f7eacd");
    }
    for(let k=0;k<4;k++)bow([w*.063,h*.23+4*k],[w*.516,h*.12+4*k],[w*.699,h*.379+4*k],k%2?"#243f45":"#eff5ed",4.2);
    for(let i=0;i<7;i++)rect(w*(.076+i*.092),h*(.181+.004*(i-1)**2),1.25,14,"#344453");
    for(const j of [.226,.479]){
      const u=w*j,v=h*(.49+j*.3);
      oval(u+1,v+1,4.3,3.6,"#725f54");oval(u,v,4,3.4,"#fff2bb");
      for(const d of [-1,1])rect(u+d*6-1,v-1,2.8,3.4,"#486f63",.8);
      mark(u,v);
    }
  }else if(c.key==="west" && n==="西区图书馆"){
    rect(0,0,w,h,"#dfc49d");
    for(const a of [.244,.734]){
      oval(w*a,h*.472,w*.211,h*.374,"#bc916d");
      oval(w*a,h*.422,w*.204,h*.351,"#eecc9d");
      for(const j of [.12,.17,.224])oval(w*a,h*.42,w*j,h*j*1.38,"#f9e8b9",1.7);
    }
    for(let i=0;i<4;i++){
      const k=i*4;
      bow([w*.095,h*.5+k],[w*.485,h*.91+k],[w*.928,h*.459+k],i%2?"#57949f":"#f6efdf",4.1);
    }
    rib(w*.361,h*.333,w*.248,h*.265,true);
    for(const [a,v] of [[.161,.377],[.242,.302],[.677,.365],[.758,.294]])rib(w*a,h*v,w*.072,h*.14);
    rect(w*.445,h*.236,w*.096,h*.43,"#bd876b",2.5);
    rib(w*.451,h*.244,w*.08,h*.33,true);
  }else if(c.key==="jimei" && n==="图书馆"){
    // The curved outline is clipped to the actual footprint. A long light
    // arcade and a pair of sloped brick roofs make it visible at map scale.
    rect(0,0,w,h,"#de8257");
    for(let i=0;i<w;i+=5)rect(i,0,1.2,h,"#fac98978");
    for(const k of [0,.56]){
      const y=(k+.20)*h;
      path([[w*.08,y],[w*.34,y-h*.07],[w*.77,y-h*.03],[w*.87,y+h*.07],[w*.29,y+h*.119]],"#c96647");
      for(let i=0;i<8;i++)rect(w*(.31+i*.048),y-2,1.1,h*.059,"#eea474");
      path([[w*.11,y],[w*.34,y-h*.07],[w*.77,y-h*.03],[w*.87,y+h*.07]],"#fff1c7",3);
    }
    for(let k=0;k<7;k++){
      const a=.185+k*.04;
      bow([w*(a+.12),h*.14],[w*(a-.21),h*.48],[w*(a+.18),h*.902],
        ["#ac5b36","#f7e5c1","#57959e","#a7dfdf","#559ca9","#3d7689","#fff3db"][k],w*.053);
    }
    for(let i=0;i<14;i++){
      const t=i/13,y=h*(.204+t*.632),x=w*(.23+(t-.45)**2*.65);
      path([[x,y],[x+.145*w,y+(.48-t)*14]],"#fff6d5",1.9);
      if(i%2)mark(x+.10*w,y,2.75);
    }
    rib(w*.482,h*.407,w*.347,h*.174,true);
    rib(w*.766,h*.451,w*.16,h*.082);
  }else if(c.key==="central" && /馆/.test(n)){
    const pool=b.kind==="swim";
    const hue=pool?["#567f99","#addde2","#ecf7eb","#a7d7d2","#6995aa"]:
      n==="训练馆"?["#548683","#94c1ad","#cde0c5","#9fc4a8","#507a78"]:["#4b6d7d","#86adbb","#e1e9db","#bfd2d2","#547382"];
    rect(0,0,w,h,gradient(0,h,...hue));
    for(let i=1;i<11;i++){
      const u=w*i/11;
      bow([u,0],[u-4,h*.5],[u,h],"#345a6561",4);
      bow([u-1,0],[u-5,h*.5],[u-1,h],"#fffde6b8",2);
    }
    for(const t of [.22,.738])rib(w*.084,h*t,w*.832,h*.097,pool);
    const size=Math.min(22,h*.195);
    oval(w*.5,h*.533,size*1.42,size*.942,"#284c6857");
    oval(w*.5,h*.491,size*1.42,size*.962,"#fffae5");
    oval(w*.5,h*.491,size*1.28,size*.835,pool?"#4797b3":"#417775");
    g.save();g.translate(w*.5,h*.49);
    if(pool){
      for(const j of [-4,1,6]){
        g.beginPath();g.moveTo(-13,j);g.bezierCurveTo(-6,j-8,4,j+7,13,j-1);
        g.lineWidth=1.8;g.strokeStyle="#fffbe3";g.stroke();
      }
    }else{
      oval(0,0,12,12,"#d98049");oval(0,0,12,12,"#ffecc7",1.65);
      path([[-12,0],[12,0]],"#fff0cf",1.36);path([[0,-12],[0,12]],"#fff0cf",1.36);
      for(const f of [-1,1])bow([-7,f*10],[0,f*2],[7,f*10],"#ffeac8",1.35);
    }
    g.restore();
  }else if(old && /天文台/.test(n)){
    rect(0,0,w,h,"#96a9b1");
    for(let i=0;i<w;i+=8)rect(i,0,1,h,"#e1ece8");
    rib(w*.06,h*.35,w*.189,h*.333);rib(w*.741,h*.33,w*.184,h*.335);
    oval(w*.49,h*.50,24,12,"#374852");oval(w*.49,h*.44,23,11,"#f9eacf");
  }else if(/艺术会堂|体育馆/.test(n)){
    const tint=c.key==="jimei"&&b.kind!=="gym";
    rect(0,0,w,h,tint?"#ae513f":"#5b9597");
    for(let i=0;i<8;i++){
      const d=h*(i+.385)/8;
      bow([0,d],[w*.39,d-h*.147],[w,d+h*.028],tint?"#d57b50":"#8bbab1",h/8*.88);
      bow([0,d],[w*.39,d-h*.147],[w,d+h*.028],"#fff3d998",2);
    }
    rib(w*.163,h*.28,w*.65,h*.222,true);
  }else {g.restore();return false;}
  g.restore();
  return true;
}
function landmarkFront(g,b,c,wide,lights){
  const {name,box:{x,y,w,h},roof}=b;
  const {rect,oval,path,gradient}=scenePaint(g);
  if(name==="天文学系天文台"){
    const X=x+w*.49,Y=y-roof+h*.494;
    g.save();g.translate(X,Y);
    oval(1,2,23.7,13,"#4b6169");oval(0,0,22,12,"#f6ecda");
    rect(-19,-13,38,13,"#9eacb2");oval(0,-2,19,10,"#a0b7c3");
    const metal=g.createRadialGradient(-9,-17,1,-5,-15,27);
    metal.addColorStop(0,"#fffee7");metal.addColorStop(.52,"#cee1dd");metal.addColorStop(1,"#7799ad");
    g.beginPath();g.arc(0,-10,19,Math.PI,2*Math.PI);g.ellipse(0,-10,19,9,0,0,Math.PI);g.fillStyle=metal;g.fill();
    path([[-6,-28],[0,-29],[12,-4],[6,-2]],"#354d67");
    path([[-7,-28],[6,-2]],"#faf6dd",2);path([[1,-28],[13,-4]],"#f5f1ec",2);
    for(const d of [-13,-7,0,7,13])rect(d-1,1,2,3,"#426177");
    g.restore();
  }
  if(!wide)return;
  const [a,d]=wide,W=d.x-a.x;
  const high=c.key==="gaoxin"&&/图书/.test(name),first=c.key==="east"&&name==="第一教学楼";
  const sports=c.key==="central"&&/馆/.test(name);
  const hospital=/医院/.test(name);
  const east=c.key==="east"&&name==="东区图书馆";
  if(!high&&!sports&&!first&&!east&&!hospital||W<25)return;
  g.save();g.translate(a.x,a.y);g.transform(1,(d.y-a.y)/W,0,1,0,0);
  const cx=W*.5,width=Math.min(W-6,east?60:high?55:42);
  if(high){
    rect(1,-roof+1,W-2,roof-3,"#884236");
    const cols=Math.floor((W-2)/7);
    const sw=(W-2)/cols;
    for(let i=0;i<cols;i++){
      const X=i*sw+2;
      rect(X,-roof+3,sw*.73,roof-8,gradient(-roof,-2,"#244f60","#6498ae","#33616e"));
      rect(X-2,-roof+3,2,roof-4,"#d86745");
      if(i%2===0)lights.push({x:a.x+X+1,y:a.y+(d.y-a.y)*X/W-roof*.53,w:1.3});
    }
    for(let j=0;j<3;j++)rect(1,-roof+2+j*roof*.3,W-2,2,"#be583b");
    rect(0,-roof,W,2,"#fbefe2");
  }
  if(sports)rect(2,-roof+4,W-4,4,"#507684");
  const H=Math.min(roof-3,east||first?29:22);
  rect(cx-width*.5,-H,width,H,first||east?"#f7debc":"#d9e0d7");
  rect(cx-width*.44,-H+3,width*.88,H-3,"#184d60");
  for(let i=-2;i<=2;i++){
    const L=cx+width*i*.151;
    rect(L-width*.064,-H+6,width*.124,H-6,gradient(-H,0,"#639eac","#28475a"));
    rect(L-width*.064,-H+6,1,H-6,"#f2e1c3");
  }
  for(const i of [-.427,.427])rect(cx+width*i-2,-H+2,4,H,"#fff4d8");
  rect(cx-width*.535,-H,width*1.07,4,first?"#996047":"#ffefce");
  for(let j=0;j<3;j++){
    rect(cx-width/2-j*1.7,j*2,width+j*3.4,2,"#b89978");
    rect(cx-width/2-j*1.7,j*2,width+j*3.4,1.2,"#ffecc9");
  }
  if(hospital){
    oval(cx,-H-4,8,8,"#faf6d7");rect(cx-2,-H-10,4,12,"#439282");rect(cx-6,-H-6,12,4,"#439282");
  }
  g.restore();
}
function campusStreetFurniture(g,layout,layer,free,lights){
  if(!streetArt.naturalWidth)return;
  const {blocks,c}=layout;
  const occupied=layer.filter(q=>Number.isFinite(q.x)).map(q=>({x:q.x,y:q.z}));
  const used=[];
  // Preserve the random stream used for trees. Locate decor on clear ground
  // beside selected buildings. No scenery is added to the collision grid.
  for(const b of blocks) {
    const {name,box}=b;
    if(!name || box.w<42 || b.kind==="gate")continue;
    let id=/活动中心|图书|体育馆|学术交流|教学楼/.test(name)?6:/宿舍|公寓|知行苑|博学苑/.test(name)?4:
      /食堂|学科楼|工程|实验楼|信智大楼/.test(name)?5:/礼堂|校史|会堂|综合馆|研究中心/.test(name)?7:-1;
    if(id===-1)continue;
    const size=id===4?31:id===6?34:id===7?28:30;
    for(const [p,q] of [[.775,1],[.176,1],[1,.68],[0,.58],[.35,0],[.74,0]]){
      const x=box.x+box.w*p+(p===1?21:p===0?-21:0);
      const y=box.y+box.h*q+(q===1?26:q===0?-22:0);
      if(!free(x,y) || !free(x-8,y) || !free(x+8,y) || !free(x,y-7))continue;
      if(occupied.some(t=>Math.abs(x-t.x)<23&&Math.abs(y-t.y)<24)||used.some(t=>Math.hypot(x-t.x,y-t.y)<103))continue;
      if(Math.hypot(layout.point(c.spawn).x-x,layout.point(c.spawn).y-y)<40)continue;
      used.push({x,y});
      if(id===4||id===5)lights.push({x,y:y-size*.63,w:1.85});
      layer.push({x,z:y,paint(){
        g.save();g.fillStyle="#27423840";g.beginPath();g.ellipse(x+1,y+1,size*.46,size*.153,0,0,Math.PI*2);g.fill();
        figureFrame(g,streetArt,4,3,id%4,Math.floor(id/4),x,y+2,size);g.restore();
      }});
      break;
    }
  }
}
function drawScholarBronze(g,x,y) {
  const {rect,path,oval,gradient}=scenePaint(g);
  g.save();g.translate(x,y);
  const metal=gradient(-42,0,"#71927e","#425d54","#30534e","#2b403e");
  oval(1,0,15,3,"#30514846");rect(-10,-2,20,3,"#304a43",1);
  for(const d of [-1,1]){
    path([[d*1,-15],[d*5,-16],[d*6,-2],[d*2,-2]],"#294239");
    oval(d*5,-2,3.6,1.4,"#233c38");
  }
  path([[-8,-28],[-3,-30],[3,-30],[8,-26],[8,-18],[6,-19],[7,-9],[-7,-9],[-6,-18],[-9,-18]],metal);
  path([[-6,-26],[-4,-18],[-6,-10],[-3,-11],[-1,-22]],"#789782");
  path([[-3,-29],[2,-24],[4,-29]],"#9bb09b");
  oval(.5,-34,4.86,5.92,"#2d4a43");oval(0,-33,4.2,4.7,"#749182");
  oval(-.5,-36,4.4,2.5,"#2c4a44");
  oval(-2,-33,1.6,1.1,"#29413c");oval(2,-33,1.5,1.1,"#29413c");
  path([[0,-22],[8,-20],[7,-14],[-1,-16]],"#c2a67b");
  rect(0,-21,7,5,"#42625a",.72);
  oval(6,-17,1.9,2.4,"#80a08a");oval(-8,-17,1.7,2,"#607f69");
  g.restore();
}
