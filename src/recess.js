// Short after-class activities are always optional. A completed moment can
// enter the conversation only if the resident was actually in the room.
const recessGames={
  basketball:{id:23,label:"投个篮",title:"篮下练习",verb:"投篮",note:"一起投进了一记漂亮的空心球。",reply:"刚才那一球，球网轻轻响了一下。再来一球吗？"},
  badminton:{id:24,label:"发一球",title:"羽球落点",verb:"发球",note:"一起练羽毛球，发球刚好落进了角落的小圈。",reply:"刚才那个落点选得好，下一次我可要往前站一点啦。"},
  tennis:{id:33,label:"发一球",title:"网球落点",verb:"发球",note:"一起练网球，把球发到了画好的落点里。",reply:"那一球我看得很清楚，就落在线里面。手感还在吗？"},
  observatory:{id:26,label:"看星图",title:"寻找北斗七星",note:"在天文台对着星图，一起认出了北斗七星。",reply:"七颗星都找到了！下次晚上抬头，也许一眼就能认出那把勺子。"}
};
function activityInRoom(room) {
  if(!campusBlueprint()||!isInsideBuildingView()||state.floorOverview)return null;
  const theme=roomTheme(room);
  return Object.hasOwn(recessGames,theme)?recessGames[theme]:null;
}
function rememberRecess(p,room) {
  for(const entry of room.activities||[]){
    if(!Object.hasOwn(recessGames,entry))continue;
    rememberMeeting(p,"recess-"+entry,recessGames[entry].note);
  }
}
function recessGreeting(p) {
  const id=p.experiences.at(-1)?.id;
  if(!id?.startsWith("recess-"))return "";
  return recessGames[id.slice(7)]?.reply||"";
}
function openRecess() {
  const b=peekSelectedBuildingMemory();
  if(!b || inputBlocked() || !activityInRoom(getSelectedRoom()))return;
  stopWalking();
  if(!b.rooms.length)addRoomToSelectedBuilding();
  const room=getSelectedRoom(),game=state.gameData;
  const theme=roomTheme(room),activity=activityInRoom(room);
  if(!room || !activity)return;
  const stars=theme==="observatory";
  const panel=document.createElement("dialog");
  panel.id="recess";panel.className="field-dialog";
  panel.setAttribute("aria-labelledby","recessTitle");
  const host=roomGuide(b);
  const partner=!host.remote && (!host.room || host.room===room);
  const title=getBuildingDisplayName(getStructureRegionById(b.id),b);
  const hint=stars?"按亮光提示，依次点亮星星。":theme==="basketball"?
    "拖动力度，让弧线穿过篮圈。":"拖动力度，让球越过网落进金圈。";
  panel.innerHTML=`<div class="field-head"><div><small>${escapeHtml(title)}</small><h2 id="recessTitle">${activity.title}</h2></div>
    <button type="button" class="bare modal-x" data-quit aria-label="结束练习">${ink("close")}</button></div>
    <div class="recess-content"><div class="recess-stage">
      <canvas width="1120" height="640" role="img" aria-label="${hint}"></canvas>
      ${stars?'<div class="sky-buttons"></div>':""}</div>
    <div class="recess-feedback"><p role="status">${hint}</p><b></b></div>
    ${stars?"":`<label class="shot-power">轻<input aria-label="击球力度" type="range" value="46" min="0" max="100" step="1">重</label>`}
    <div class="recess-actions"><button type="button" data-play class="mem-button main wide"></button>
    <button type="button" class="mem-button text" data-share hidden>${ink("chat")}和${escapeHtml(host.name)}聊聊</button></div>
    </div>`;
  document.body.append(panel);
  const canvas=panel.querySelector("canvas"),button=panel.querySelector("[data-play]");
  const g=canvas.getContext("2d");
  g.scale(2,2);g.lineCap=g.lineJoin="round";
  const say=panel.querySelector('[role="status"]'),count=panel.querySelector(".recess-feedback b");
  const share=panel.querySelector("[data-share]");
  const valid=()=>panel.open && game===state.gameData && getSelectedRoom()===room;
  const completed=()=>{
    if(!valid() || !partner)return;
    share.hidden=false;
    const moments=room.activities ||= [];
    if(!moments.includes(theme)){
      moments.push(theme);
      if(host.person)rememberRecess(host.person,room);
      room.updatedAt=new Date().toISOString();
      markGameDirty({keepExplorationCache:true});
      renderGamePanel({force:true});
    }
  };
  share.onclick=()=>{if(valid()){panel.close();meetSomeone();}};
  panel.querySelector("[data-quit]").onclick=()=>panel.close();
  panel.showModal();
  const controls={canvas,g,button,count,say,panel,completed,valid,hint,activity,theme};
  const dispose=stars?playStarChart(controls):playBall(controls);
  panel.onclose=()=>{dispose?.();panel.remove();queueDraw();};
}
function drawPracticeBackdrop(g,theme,target){
  const {rect,path,oval,gradient,glow}=scenePaint(g);
  const night=sceneTime().hour==="night",basket=theme==="basketball";
  const shade=night?"#294a5c":basket?"#609b99":"#4a9783";
  campusVista(g,0,0,560,222);
  rect(0,178,560,61,"#2850518c");
  for(let x=-60;x<625;x+=12){
    for(let d of [-1,1])path([[x,178],[x+60*d,238]],"#e8f6dc48",.9);
  }
  rect(0,177,560,4,shade);
  for(let i=0;i<9;i++)rect(i*70,173,4,65,shade);
  rect(0,236,560,84,gradient(236,320,shade,night?"#165064":basket?"#368986":"#468aa5"));
  rect(0,236,560,3,"#fff2ce");
  path([[0,263],[560,263]],"#f8f1dccc",2);
  if(basket){
    path([[target-90,251],[560,251],[560,305],[target-141,305]],night?"#825454":"#c9754e");
    path([[target-90,251],[560,251],[560,305],[target-141,305],[target-90,251]],"#fff6d7",2);
    oval(target-6,275,56,8,"#13394346");
    rect(target+18,269,45,11,"#284653",4);
    rect(target+19,267,43,7,"#4a7882",3);
    rect(target+34,94,9,179,"#335a68",3);
    rect(target+36,97,3,179,"#689096",1.5);
    path([[target+37,149],[target+25,130]],"#486974",3);
    rect(target+28,109,13,5,"#486974");
    rect(target+15,53,19,87,"#486974",3);
    rect(target+20,57,10,78,"#f9f4db",2);
    rect(target+18,64,9,58,"#bed9d4");
    rect(target+16,78,4,43,"#de643c");
    rect(target+26,58,3,76,"#97bccc");
    const flash=night?"#fef3b0aa":"#fff5de33";glow(target,119,49,flash);
    for(let k=-3;k<=3;k++){
      path([[target+6*k,118],[target+3*k,145]],"#fffcedc7",1.3);
      path([[target+6*k,118],[target-3*k,145]],"#fffcedaf",1.3);
    }
    oval(target,145,9,2,"#fffdee",1.5);
    oval(target,118,19,4,"#8a3930",4);oval(target,117,19,4,"#ff7e3f",2.6);
  }else {
    const H=theme==="badminton"?142:168;
    rect(253,H,16,274-H,"#1b465e88");
    for(let y=H;y<270;y+=4)rect(252,y,17,.75,"#223448a8");
    rect(258,H-4,4,279-H,"#143d54",2);rect(251,H-2,19,5,"#fffdeb",1);
    oval(target,271,34,9,"#ffc84a74");oval(target,271,34,9,"#ffdf73",3);
    oval(target,271,10,3,"#fffbd6");
    for(const x of [target-39,target+39]){
      path([[x-6,268],[x,253],[x+6,268]],"#e87d43");rect(x-7,267,14,3,"#fff4de",1);
    }
  }
}
function playBall({canvas,g,button,count,say,panel,completed,valid,hint,activity,theme}) {
  const {oval,rect,path,glow}=scenePaint(g);
  const basket=theme==="basketball",bird=theme==="badminton";
  const power=panel.querySelector("input");
  const stations=basket?[423,390,464,361,447]:[428,362,461,406,486];
  const poses=basket?[79,126,62,99,147]:[78,91,64,98,110];
  const back=document.createElement("canvas");back.width=1120;back.height=640;
  const bg=back.getContext("2d");bg.scale(2,2);
  let round=0,hits=0,attempts=0,running=false,raf=0,scored=false;
  let target,start;
  // Screen coordinates. Horizontal speed is the player's only control.
  // The descent reaches hoop height or ground level at t=1.
  const point=t=>({
    x:start+(basket?165:191)*t+Number(power.value)*(basket?2.68:2.32)*t,
    y:basket?218-534*t+434*t*t:216-619*t+665*t*t
  });
  const assessment=()=>{
    const error=point(1).x-target;
    const net=point((260-start)/(point(1).x-start)).y;
    const blocked=!basket&&net>(bird?133:160);
    return {blocked,error,ok:!blocked&&Math.abs(error)<(basket?11:30)};
  };
  function ball(x,y,t){
    g.save();g.translate(x,y);
    if(bird){
      g.rotate(Math.atan2(-619+1330*t,point(1).x-start));
      path([[-2,-3],[-16,-8],[-16,8],[-2,3]],"#fffced");
      for(const v of [-7,0,7])path([[-1,v*.41],[-16,v]],"#b6d3c8",1);
      rect(-6,-5,3,10,"#36587a");oval(0,0,4.6,4.6,"#ffe090");
    }else{
      g.rotate(t*9);const size=basket?9.3:6.9;
      oval(0,0,size+1,size+1,basket?"#923b24":"#688c2f");oval(0,0,size,size,basket?"#f1893e":"#ddeb43");
      if(basket){
        path([[-9,0],[9,0]],"#75391e",1);path([[0,-9],[0,9]],"#75391e",1);
      }
      for(const d of [-1,1]){
        g.beginPath();g.moveTo(size*.56*d,-size*.8);g.quadraticCurveTo(0,0,size*.56*d,size*.8);
        g.strokeStyle=basket?"#743b20":"#fffdec";g.lineWidth=1;g.stroke();
      }
      oval(-2,-4,2.5,1.4,"#fff7d36e");
    }
    g.restore();
  }
  function paint(t=0){
    g.drawImage(back,0,0,560,320);
    const {ok,blocked}=assessment();
    const landing=point(1);
    if(!t){
      for(let i=1;i<=22;i++){
        const p=point(i/22);
        oval(p.x,p.y,i===22?7:3.1,i===22?7:3.1,"#173f59a4");
        oval(p.x,p.y,i===22?5:2.2,i===22?5:2.2,i===22?"#ffd361":"#fffcef");
      }
    }
    const pos=point(t);
    if(blocked && pos.x>=252){
      const first=(252-start)/(landing.x-start),hit=point(first);
      pos.x=252-(t-first)*111;pos.y=hit.y+(t-first)*410;
    }
    if(basket&&pos.x>target+10&&landing.x>target+10){
      const first=(target+10-start)/(landing.x-start),hit=point(first);
      if(hit.y>48 && hit.y<144){
        pos.x=target+10-(t-first)*123;pos.y=hit.y+Math.max(0,t-first)*246;
      }
    }
    if(ok && basket && t>1){pos.x=landing.x+(target-landing.x)*Math.min(1,(t-1)*7);pos.y=118+219*(t-1)+215*(t-1)**2;}
    const floor=basket?266:263;
    if(pos.y>floor){
      const d=pos.y-floor;
      pos.y=floor-(bird?0:Math.max(0,Math.sin(Math.min(Math.PI,d*.017))*22));
      if(!basket)pos.x=blocked?232:landing.x+(t-1)*(bird?7:51);
    }
    const progress=Math.min(t,1);
    if(ok&&t>=1){
      glow(target,basket?117:270,52,"#ffde69ae");
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5,r=23+(t-1)*59;
        const x=target+Math.cos(a)*r,y=(basket?117:270)+Math.sin(a)*r*.76;
        oval(x,y,2,2,"#fff1a8");
      }
    }
    oval(pos.x,274,12-progress*2,3,"#11374855");
    ball(pos.x,pos.y,t);
    if(basket && t>.91 && ok){
      g.beginPath();g.ellipse(target,118,19,4,0,0,Math.PI);g.strokeStyle="#ff9556";g.lineWidth=3;g.stroke();
    }
  }
  function reset(){
    target=stations[round%stations.length];start=poses[round%poses.length];
    drawPracticeBackdrop(bg,theme,target);
    // Use the equipped standing body, including a custom portrait when set.
    walkFrame(bg,{x:start-28,y:276,height:106,subject:state.gameData.player});
    power.value=round%2?68:46;
    say.textContent=hint;count.textContent="命中 "+hits+" / "+attempts;
    scored=false;button.textContent=activity.verb;power.disabled=false;paint();
  }
  const aim=()=>{
    if(!valid()||running||scored)return;
    say.textContent=hint;paint();
  };
  power.oninput=aim;
  const adjust=e=>{
    if(running||scored||!valid())return;
    const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*560/b.width;
    power.value=Math.round((x-start-(basket?165:191))/(basket?2.68:2.32));
    aim();
  };
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);adjust(e);};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))adjust(e);};
  button.onclick=()=>{
    if(!valid()||running)return;
    if(scored){round++;reset();return;}
    const {ok,blocked,error}=assessment();
    running=true;power.disabled=true;button.disabled=true;
    const startTime=performance.now();
    const finish=()=>{
      if(!valid())return;
      running=false;button.disabled=false;
      attempts++;scored=ok;
      if(ok){
        hits++;say.textContent=basket?"空心入网！换个位置，再试一球？":"好球！正好落在圈里。";
        button.textContent="换个位置";completed();
      }else{
        say.textContent=blocked?"碰网了，稍微再用力些。":error<0?"差了一点。试着把力度往右调。":"稍远了些。把力度往左调一点。";
        power.disabled=false;button.textContent="再来一球";
      }
      count.textContent="命中 "+hits+" / "+attempts;
    };
    const animate=now=>{
      if(!valid())return;
      const end=basket?1.48:1.21;
      const t=matchMedia("(prefers-reduced-motion: reduce)").matches?end:Math.min(end,(now-startTime)/803);
      paint(t);
      if(t===end)finish();
      else raf=requestAnimationFrame(animate);
    };
    raf=requestAnimationFrame(animate);
  };
  reset();
  return ()=>cancelAnimationFrame(raf);
}
function playStarChart({canvas,g,button,count,say,panel,completed,hint}) {
  const {rect,oval,path,gradient,glow}=scenePaint(g);
  const sky=panel.querySelector(".sky-buttons");
  const points=[[75,124],[147,98],[203,114],[262,157],[279,226],[391,220],[433,130]];
  const buttons=points.map(([x,y],i)=>{
    const dot=document.createElement("button");
    dot.type="button";dot.setAttribute("aria-label","第"+(i+1)+"颗星");
    dot.style.left=x/560*100+"%";dot.style.top=y/320*100+"%";
    dot.onclick=()=>choose(i);sky.append(dot);
    return dot;
  });
  let n=0;
  function draw(){
    rect(0,0,560,320,gradient(0,320,"#0b2147","#1c3f68","#557090","#c79c94"));
    for(let i=0;i<5;i++)glow(290-i*70,10+i*51,108,"#9595dc20","#777fbe00");
    for(let i=0;i<247;i++){
      const x=i*37.481%560,y=i*i*13.407%290;
      const r=.23+(i%7)/9;oval(x,y,r,r,i%4?"#fdf5d4a0":"#90cbf8");
    }
    glow(501,54,56,"#ffdca951");oval(501,54,17,17,"#ffeecb");oval(494,49,16,16,"#1e3a60");
    for(let i=0;i<21;i++){
      const X=28*i,Y=287+11*Math.sin(i*6.61);
      rect(X,Y,29,76,"#162e46");
      for(let j=0;j<3;j++)if((i+j*3)%5)rect(X+5+j*7,Y+5,4,6,i%2?"#c9a67b":"#2b4962");
      if(i%3===0)oval(X,Y+12,34,24,"#0d283b");
    }
    rect(0,308,560,16,"#10263b");
    for(let i=1;i<n;i++)path([points[i-1],points[i]],"#fbe397",2);
    if(n===7)path([points[6],points[3]],"#fbe397",2);
    points.forEach(([x,y],i)=>{
      const done=i<n,next=n===i;
      glow(x,y,next?39:24,done?"#ffd675a9":next?"#ffeeacf5":"#a1c7ff56","#7bb7ff00");
      oval(x,y,done?5:4,done?5:4,done?"#ffe797":"#f7fafc");
      if(next||done){
        path([[x,y-11],[x+2,y-2],[x+10,y],[x+2,y+2],[x,y+11],[x-2,y+2],[x-10,y],[x-2,y-2]],"#fffadd");
      }
      if(next)oval(x,y,17,17,"#ffec96",1.8);
      buttons[i].disabled=done;buttons[i].tabIndex=next?0:-1;
    });
    count.textContent=n+" / 7";
    button.textContent=n===7?"再看一遍":"点亮下一颗";
  }
  function choose(i){
    if(n===7){n=0;say.textContent=hint;draw();return;}
    if(i!==n){say.textContent="先找找金圈里的那颗星。";return;}
    n++;draw();
    if(n===7){
      say.textContent="七颗星连成一把勺子。这就是北斗七星。";
      completed();
    }else say.textContent=n===4?"勺柄找到了！现在来连勺身。":"顺着金圈，把星星连起来。";
  }
  button.onclick=()=>choose(n);
  draw();
}
